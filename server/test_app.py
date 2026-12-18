import os
import unittest
from datetime import datetime, timedelta, timezone

os.environ["DATABASE_URL"] = "sqlite://"

from server.app import Appointment, User, app as base_app, db


class CareBridgeApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = base_app
        cls.app.config.update(
            TESTING=True,
            SQLALCHEMY_DATABASE_URI="sqlite://",
            JWT_SECRET_KEY="test-key-that-is-not-used-outside-tests",
        )
        cls.context = cls.app.app_context()
        cls.context.push()
        db.create_all()

    @classmethod
    def tearDownClass(cls):
        db.session.remove()
        db.drop_all()
        cls.context.pop()

    def setUp(self):
        db.session.remove()
        db.drop_all()
        db.create_all()
        self.client = self.app.test_client()

    def register(self, role, email):
        payload = {
            "first_name": email.split("@")[0],
            "last_name": "Test",
            "email": email,
            "password": "valid-test-password",
            "role": role,
        }
        if role == "doctor":
            payload["specialty"] = "Cardiology"
        response = self.client.post("/api/auth/register", json=payload)
        self.assertEqual(response.status_code, 201, response.get_json())
        return response.get_json()["user"]

    def token_for(self, email):
        response = self.client.post("/api/auth/login", json={"email": email, "password": "valid-test-password"})
        self.assertEqual(response.status_code, 200, response.get_json())
        return response.get_json()["access_token"]

    def test_registration_rejects_admin_role(self):
        response = self.client.post("/api/auth/register", json={
            "first_name": "Not",
            "last_name": "Admin",
            "email": "not-admin@example.test",
            "password": "valid-test-password",
            "role": "admin",
        })
        self.assertEqual(response.status_code, 400)
        self.assertEqual(User.query.count(), 0)

    def test_patient_cannot_read_another_patients_records(self):
        first = self.register("patient", "first@example.test")
        second = self.register("patient", "second@example.test")
        token = self.token_for("first@example.test")
        response = self.client.get(
            f"/api/patients/{second['id']}/medical-records",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(response.status_code, 403)
        self.assertNotEqual(first["id"], second["id"])

    def test_doctor_requires_approval_and_a_confirmed_care_relationship(self):
        patient = self.register("patient", "patient@example.test")
        doctor = self.register("doctor", "doctor@example.test")
        patient_token = self.token_for("patient@example.test")
        doctor_token = self.token_for("doctor@example.test")
        record_url = f"/api/patients/{patient['id']}/medical-records"

        blocked = self.client.get(record_url, headers={"Authorization": f"Bearer {doctor_token}"})
        self.assertEqual(blocked.status_code, 403)

        doctor_model = db.session.get(User, doctor["id"])
        doctor_model.doctor_approved = True
        db.session.commit()
        appointment = Appointment(
            patient_id=patient["id"],
            doctor_id=doctor["id"],
            scheduled_at=datetime.now(timezone.utc) + timedelta(days=2),
        )
        db.session.add(appointment)
        db.session.commit()

        pending = self.client.get(record_url, headers={"Authorization": f"Bearer {doctor_token}"})
        self.assertEqual(pending.status_code, 403)
        pending_directory = self.client.get("/api/patients", headers={"Authorization": f"Bearer {doctor_token}"})
        self.assertEqual(pending_directory.get_json()["patients"], [])
        accepted = self.client.patch(
            f"/api/appointments/{appointment.id}",
            json={"status": "Confirmed"},
            headers={"Authorization": f"Bearer {doctor_token}"},
        )
        self.assertEqual(accepted.status_code, 200, accepted.get_json())

        allowed = self.client.get(record_url, headers={"Authorization": f"Bearer {doctor_token}"})
        self.assertEqual(allowed.status_code, 200)
        authorized_directory = self.client.get("/api/patients", headers={"Authorization": f"Bearer {doctor_token}"})
        self.assertEqual(authorized_directory.get_json()["patients"][0]["id"], patient["id"])

        invalid_reschedule = self.client.patch(
            f"/api/appointments/{appointment.id}",
            json={"scheduled_at": "2020-01-01T10:00:00Z"},
            headers={"Authorization": f"Bearer {patient_token}"},
        )
        self.assertEqual(invalid_reschedule.status_code, 400)
        valid_time = (datetime.now(timezone.utc) + timedelta(days=5)).isoformat()
        rescheduled = self.client.patch(
            f"/api/appointments/{appointment.id}",
            json={"scheduled_at": valid_time},
            headers={"Authorization": f"Bearer {patient_token}"},
        )
        self.assertEqual(rescheduled.status_code, 200, rescheduled.get_json())


if __name__ == "__main__":
    unittest.main()
