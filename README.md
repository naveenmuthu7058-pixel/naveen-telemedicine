# CareBridge — Telemedicine Management System

A responsive React and Flask application for online doctor discovery, appointment management, patient records, digital prescriptions, role-based dashboards, and a browser-based video-room demo.

## Project layout

- `src/` — React single-page application (Vite)
- `server/app.py` — Flask REST API, SQLAlchemy models, JWT authentication, and authorization checks
- `server/.env.example` — backend configuration template

## Run the frontend

```powershell
npm install
npm run dev
```

The client runs at `http://localhost:5173`. Without a signed-in account, the landing page offers separate Patient, Doctor, and Admin demo portals. Demo data exists only in page memory, is not connected to a live patient record, and is cleared when the page is refreshed. Authentication tokens and health data are not persisted by the browser client.

Set `VITE_API_URL` in a root `.env` file to point to a different API URL. The default is `http://localhost:5000/api`.

## Run the Flask API with MySQL

1. Create a MySQL database and a dedicated database user with access only to that database.
2. Create and activate a Python virtual environment, then install the API requirements:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r server\requirements.txt
   ```

3. Copy `server\.env.example` to `server\.env`. Set strong, unique `SECRET_KEY`, `JWT_SECRET_KEY`, `ADMIN_PASSWORD`, and database credentials. Do not commit this file.
4. Initialize the schema and bootstrap the optional first administrator:

   ```powershell
   $env:FLASK_APP = "server.app"
   flask init-db
   ```

5. Start the development API:

   ```powershell
   flask run --port 5000
   ```

   `GET http://localhost:5000/api/health` checks that the API process is reachable.

Doctor registrations are held for administrator credential approval. Admin accounts are created only by the optional first-admin bootstrap, not by public registration. Doctors must have an approved account and an appointment relationship to read a patient's chart or write a prescription. The API returns record metadata only; production deployments must add private object storage, secure file upload/scanning, audit retention, rate limiting, TLS, backups, and jurisdiction-specific privacy/security controls before handling real patient information.

## Main API routes

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/doctors`, `GET /api/patients` (patient directory restricted to administrators and a treating doctor)
- `GET /api/appointments`, `POST /api/appointments`, `PATCH /api/appointments/<id>`
- `GET|POST /api/patients/<id>/medical-records`
- `GET|POST /api/patients/<id>/prescriptions`
- `GET /api/admin/stats`, `GET /api/admin/doctors`, `PATCH /api/admin/doctors/<id>`

Run the API authorization tests with `python -m unittest server.test_app`.

The browser video room requests local camera/microphone permission and displays a local preview. Peer-to-peer calls require a signaling service and STUN/TURN configuration; this project does not claim to provide production WebRTC signaling or end-to-end video calls. File uploads and payment processing are also not enabled. The browser-only demo uses in-memory clinical data; real persistence is through the API and MySQL. Do not use sample data or this starter implementation for real clinical care until the deployment security controls described above are in place.
