import os
import re
from datetime import datetime, timezone
from functools import wraps

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_jwt_extended import JWTManager, get_jwt_identity, jwt_required
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import or_
from werkzeug.security import check_password_hash, generate_password_hash

load_dotenv()

db = SQLAlchemy()
jwt = JWTManager()


class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    first_name = db.Column(db.String(80), nullable=False)
    last_name = db.Column(db.String(80), nullable=False)
    email = db.Column(db.String(254), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(16), nullable=False, default="patient", index=True)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    doctor_approved = db.Column(db.Boolean, nullable=False, default=False)
    specialty = db.Column(db.String(100))
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))

    def public(self):
        return {
            "id": self.id,
            "name": f"{self.first_name} {self.last_name}".strip(),
            "email": self.email,
            "role": self.role.capitalize(),
            "specialty": self.specialty,
            "doctor_approved": self.doctor_approved if self.role == "doctor" else None,
        }


class Appointment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False, index=True)
    doctor_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False, index=True)
    scheduled_at = db.Column(db.DateTime(timezone=True), nullable=False)
    kind = db.Column(db.String(32), nullable=False, default="Video consultation")
    status = db.Column(db.String(16), nullable=False, default="Pending", index=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    patient = db.relationship("User", foreign_keys=[patient_id])
    doctor = db.relationship("User", foreign_keys=[doctor_id])

    def public(self):
        return {
            "id": self.id,
            "patient": self.patient.public(),
            "doctor": self.doctor.public(),
            "scheduled_at": iso_utc(self.scheduled_at),
            "kind": self.kind,
            "status": self.status,
        }


class MedicalRecord(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False, index=True)
    uploaded_by_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    title = db.Column(db.String(180), nullable=False)
    category = db.Column(db.String(60), nullable=False, default="Other document")
    storage_key = db.Column(db.String(255))
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    patient = db.relationship("User", foreign_keys=[patient_id])
    uploaded_by = db.relationship("User", foreign_keys=[uploaded_by_id])

    def public(self):
        return {
            "id": self.id,
            "title": self.title,
            "category": self.category,
            "patient_id": self.patient_id,
            "uploaded_by": self.uploaded_by.public(),
            "created_at": iso_utc(self.created_at),
        }


class Prescription(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False, index=True)
    doctor_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    medication = db.Column(db.String(180), nullable=False)
    instructions = db.Column(db.String(1000), nullable=False)
    status = db.Column(db.String(16), nullable=False, default="Active")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    patient = db.relationship("User", foreign_keys=[patient_id])
    doctor = db.relationship("User", foreign_keys=[doctor_id])

    def public(self):
        return {
            "id": self.id,
            "patient_id": self.patient_id,
            "doctor": self.doctor.public(),
            "medication": self.medication,
            "instructions": self.instructions,
            "status": self.status,
            "created_at": iso_utc(self.created_at),
        }


def error(message, status=400):
    return jsonify({"error": message}), status


def iso_utc(value):
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc).isoformat()


def current_user():
    identity = get_jwt_identity()
    if not identity:
        return None
    try:
        return db.session.get(User, int(identity))
    except (TypeError, ValueError):
        return None


def roles_required(*roles):
    def decorator(view):
        @wraps(view)
        @jwt_required()
        def wrapped(*args, **kwargs):
            user = current_user()
            if user is None or not user.is_active:
                return error("Your account is not active.", 403)
            if user.role not in roles:
                return error("You do not have permission to access this resource.", 403)
            if user.role == "doctor" and not user.doctor_approved:
                return error("Your doctor account is awaiting credential approval.", 403)
            return view(*args, **kwargs)

        return wrapped

    return decorator


def patient_access(patient_id):
    user = current_user()
    if user is None:
        return False
    if user.role == "admin" or (user.role == "patient" and user.id == patient_id):
        return True
    if user.role != "doctor" or not user.doctor_approved:
        return False
    return Appointment.query.filter(
        Appointment.patient_id == patient_id,
        Appointment.doctor_id == user.id,
        Appointment.status.in_(("Confirmed", "Completed")),
    ).first() is not None


def create_app():
    app = Flask(__name__)
    app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "development-only-change-me")
    app.config["JWT_SECRET_KEY"] = os.environ.get("JWT_SECRET_KEY", "development-jwt-only-change-me")
    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = 60 * 60 * 8
    app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get(
        "DATABASE_URL", "mysql+pymysql://telemed_user:change-this-password@localhost:3306/carebridge"
    )
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    db.init_app(app)
    jwt.init_app(app)

    origins = [origin.strip() for origin in os.environ.get("CORS_ORIGINS", "http://localhost:5173").split(",")]
    CORS(app, resources={r"/api/*": {"origins": origins}})

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "CareBridge API"})

    @app.post("/api/auth/register")
    def register():
        data = request.get_json(silent=True) or {}
        first_name = str(data.get("first_name", "")).strip()
        last_name = str(data.get("last_name", "")).strip()
        email = str(data.get("email", "")).strip().lower()
        password = str(data.get("password", ""))
        role = str(data.get("role", "patient")).strip().lower()
        specialty = str(data.get("specialty", "")).strip()
        if not first_name or not last_name or len(first_name) > 80 or len(last_name) > 80:
            return error("First and last name are required (80 characters maximum).")
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email) or len(email) > 254:
            return error("Enter a valid email address.")
        if len(password) < 10:
            return error("Password must contain at least 10 characters.")
        if role not in ("patient", "doctor"):
            return error("Choose a valid account type.")
        if role == "doctor" and not specialty:
            return error("A medical specialty is required for doctor registration.")
        if User.query.filter_by(email=email).first():
            return error("An account with this email already exists.", 409)
        user = User(
            first_name=first_name,
            last_name=last_name,
            email=email,
            password_hash=generate_password_hash(password),
            role=role,
            specialty=specialty or None,
            doctor_approved=False,
        )
        db.session.add(user)
        db.session.commit()
        return jsonify({
            "message": "Registration received. Doctor accounts require administrator approval.",
            "user": user.public(),
        }), 201

    @app.post("/api/auth/login")
    def login():
        data = request.get_json(silent=True) or {}
        email = str(data.get("email", "")).strip().lower()
        password = str(data.get("password", ""))
        user = User.query.filter_by(email=email).first()
        if user is None or not check_password_hash(user.password_hash, password) or not user.is_active:
            return error("Email or password is incorrect.", 401)
        from flask_jwt_extended import create_access_token

        return jsonify({"access_token": create_access_token(identity=str(user.id)), "user": user.public()})

    @app.get("/api/auth/me")
    @jwt_required()
    def me():
        user = current_user()
        if user is None or not user.is_active:
            return error("Your account is not active.", 403)
        return jsonify({"user": user.public()})

    @app.get("/api/doctors")
    def list_doctors():
        search = str(request.args.get("search", "")).strip()
        specialty = str(request.args.get("specialty", "")).strip()
        query = User.query.filter_by(role="doctor", is_active=True, doctor_approved=True)
        if search:
            pattern = f"%{search[:100]}%"
            query = query.filter(or_(User.first_name.ilike(pattern), User.last_name.ilike(pattern), User.specialty.ilike(pattern)))
        if specialty:
            query = query.filter(User.specialty == specialty[:100])
        return jsonify({"doctors": [doctor.public() for doctor in query.order_by(User.last_name).limit(100).all()]})

    @app.get("/api/patients")
    @jwt_required()
    def list_patients():
        user = current_user()
        if user is None or not user.is_active:
            return error("Your account is not active.", 403)
        if user.role == "admin":
            query = User.query.filter_by(role="patient", is_active=True)
        elif user.role == "doctor" and user.doctor_approved:
            query = User.query.join(
                Appointment, Appointment.patient_id == User.id
            ).filter(
                User.role == "patient",
                User.is_active.is_(True),
                Appointment.doctor_id == user.id,
                Appointment.status.in_(("Confirmed", "Completed")),
            ).distinct()
        else:
            return error("You do not have permission to access the patient directory.", 403)
        search = str(request.args.get("search", "")).strip()
        if search:
            pattern = f"%{search[:100]}%"
            query = query.filter(or_(User.first_name.ilike(pattern), User.last_name.ilike(pattern), User.email.ilike(pattern)))
        patients = query.order_by(User.last_name).limit(200).all()
        return jsonify({"patients": [
            {"id": patient.id, "name": f"{patient.first_name} {patient.last_name}".strip(), "email": patient.email}
            for patient in patients
        ]})

    @app.get("/api/appointments")
    @jwt_required()
    def list_appointments():
        user = current_user()
        if user is None or not user.is_active:
            return error("Your account is not active.", 403)
        if user.role == "admin":
            query = Appointment.query
        elif user.role == "doctor":
            if not user.doctor_approved:
                return error("Your doctor account is awaiting credential approval.", 403)
            query = Appointment.query.filter_by(doctor_id=user.id)
        else:
            query = Appointment.query.filter_by(patient_id=user.id)
        return jsonify({"appointments": [item.public() for item in query.order_by(Appointment.scheduled_at).limit(200).all()]})

    @app.post("/api/appointments")
    @roles_required("patient")
    def create_appointment():
        data = request.get_json(silent=True) or {}
        doctor_id = data.get("doctor_id")
        kind = str(data.get("kind", "Video consultation")).strip()
        try:
            doctor_id = int(doctor_id)
            scheduled_at = datetime.fromisoformat(str(data.get("scheduled_at", "")).replace("Z", "+00:00"))
        except (TypeError, ValueError):
            return error("Choose a valid doctor and appointment date.")
        if scheduled_at <= datetime.now(timezone.utc):
            return error("Appointment time must be in the future.")
        doctor = db.session.get(User, doctor_id)
        if doctor is None or doctor.role != "doctor" or not doctor.is_active or not doctor.doctor_approved:
            return error("This doctor is not available for booking.", 404)
        if kind not in ("Video consultation", "In-person visit"):
            return error("Choose a valid appointment type.")
        appointment = Appointment(
            patient_id=current_user().id,
            doctor_id=doctor.id,
            scheduled_at=scheduled_at.astimezone(timezone.utc).replace(tzinfo=None),
            kind=kind,
        )
        db.session.add(appointment)
        db.session.commit()
        return jsonify({"appointment": appointment.public()}), 201

    @app.patch("/api/appointments/<int:appointment_id>")
    @jwt_required()
    def update_appointment(appointment_id):
        user = current_user()
        appointment = db.session.get(Appointment, appointment_id)
        if user is None or not user.is_active:
            return error("Your account is not active.", 403)
        if appointment is None:
            return error("Appointment not found.", 404)
        patient_owner = user.role == "patient" and appointment.patient_id == user.id
        treating_doctor = user.role == "doctor" and appointment.doctor_id == user.id and user.doctor_approved
        administrator = user.role == "admin"
        if not (patient_owner or treating_doctor or administrator):
            return error("You do not have permission to update this appointment.", 403)
        data = request.get_json(silent=True) or {}
        if "status" in data:
            allowed = {"Cancelled"} if patient_owner else {"Confirmed", "Cancelled", "Completed"}
            status = str(data["status"])
            if status not in allowed:
                return error("This status change is not allowed.", 400)
            appointment.status = status
        if "scheduled_at" in data:
            if appointment.status in ("Cancelled", "Completed"):
                return error("Completed or cancelled appointments cannot be rescheduled.", 409)
            try:
                scheduled_at = datetime.fromisoformat(str(data["scheduled_at"]).replace("Z", "+00:00"))
            except ValueError:
                return error("Provide a valid appointment date and time.")
            if scheduled_at.tzinfo is None:
                return error("Appointment date and time must include a timezone.")
            if scheduled_at <= datetime.now(timezone.utc):
                return error("Appointment time must be in the future.")
            appointment.scheduled_at = scheduled_at.astimezone(timezone.utc).replace(tzinfo=None)
        if not {"status", "scheduled_at"}.intersection(data):
            return error("Provide an appointment status or new date and time.")
        db.session.commit()
        return jsonify({"appointment": appointment.public()})

    @app.get("/api/patients/<int:patient_id>/medical-records")
    @jwt_required()
    def list_medical_records(patient_id):
        if not patient_access(patient_id):
            return error("You are not authorized to view this patient's records.", 403)
        records = MedicalRecord.query.filter_by(patient_id=patient_id).order_by(MedicalRecord.created_at.desc()).all()
        return jsonify({"records": [record.public() for record in records]})

    @app.post("/api/patients/<int:patient_id>/medical-records")
    @jwt_required()
    def create_medical_record(patient_id):
        user = current_user()
        if not patient_access(patient_id) or user.role not in ("patient", "doctor", "admin"):
            return error("You are not authorized to add records to this chart.", 403)
        data = request.get_json(silent=True) or {}
        title = str(data.get("title", "")).strip()
        category = str(data.get("category", "Other document")).strip()
        if not title or len(title) > 180:
            return error("A record title is required (180 characters maximum).")
        record = MedicalRecord(patient_id=patient_id, uploaded_by_id=user.id, title=title, category=category[:60])
        db.session.add(record)
        db.session.commit()
        return jsonify({"record": record.public()}), 201

    @app.get("/api/patients/<int:patient_id>/prescriptions")
    @jwt_required()
    def list_prescriptions(patient_id):
        if not patient_access(patient_id):
            return error("You are not authorized to view this patient's prescriptions.", 403)
        items = Prescription.query.filter_by(patient_id=patient_id).order_by(Prescription.created_at.desc()).all()
        return jsonify({"prescriptions": [item.public() for item in items]})

    @app.post("/api/patients/<int:patient_id>/prescriptions")
    @roles_required("doctor")
    def create_prescription(patient_id):
        user = current_user()
        if not patient_access(patient_id):
            return error("An active care relationship is required to prescribe for this patient.", 403)
        data = request.get_json(silent=True) or {}
        medication = str(data.get("medication", "")).strip()
        instructions = str(data.get("instructions", "")).strip()
        if not medication or len(medication) > 180 or not instructions or len(instructions) > 1000:
            return error("Medication and valid instructions are required.")
        prescription = Prescription(patient_id=patient_id, doctor_id=user.id, medication=medication, instructions=instructions)
        db.session.add(prescription)
        db.session.commit()
        return jsonify({"prescription": prescription.public()}), 201

    @app.get("/api/admin/stats")
    @roles_required("admin")
    def admin_stats():
        return jsonify({
            "patients": User.query.filter_by(role="patient", is_active=True).count(),
            "doctors": User.query.filter_by(role="doctor", is_active=True, doctor_approved=True).count(),
            "pending_doctors": User.query.filter_by(role="doctor", doctor_approved=False).count(),
            "appointments": Appointment.query.count(),
            "pending_appointments": Appointment.query.filter_by(status="Pending").count(),
        })

    @app.get("/api/admin/doctors")
    @roles_required("admin")
    def admin_doctors():
        doctors = User.query.filter_by(role="doctor").order_by(User.created_at.desc()).all()
        return jsonify({"doctors": [doctor.public() for doctor in doctors]})

    @app.patch("/api/admin/doctors/<int:doctor_id>")
    @roles_required("admin")
    def approve_doctor(doctor_id):
        doctor = db.session.get(User, doctor_id)
        if doctor is None or doctor.role != "doctor":
            return error("Doctor not found.", 404)
        approved = (request.get_json(silent=True) or {}).get("approved")
        if not isinstance(approved, bool):
            return error("Provide an approval decision.")
        doctor.doctor_approved = approved
        db.session.commit()
        return jsonify({"doctor": doctor.public()})

    @app.cli.command("init-db")
    def init_db():
        """Create tables and optionally bootstrap an administrator from environment settings."""
        db.create_all()
        email = os.environ.get("ADMIN_EMAIL", "").strip().lower()
        password = os.environ.get("ADMIN_PASSWORD", "")
        if email and password and User.query.filter_by(email=email).first() is None:
            if len(password) < 14:
                raise SystemExit("ADMIN_PASSWORD must be at least 14 characters.")
            admin = User(
                first_name="Platform",
                last_name="Admin",
                email=email,
                password_hash=generate_password_hash(password),
                role="admin",
                is_active=True,
                doctor_approved=True,
            )
            db.session.add(admin)
            db.session.commit()
        print("Database tables are ready.")

    return app


app = create_app()
