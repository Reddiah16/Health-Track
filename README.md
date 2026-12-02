# HealthTrack — Patient Symptom Tracker

**Live Demo:** https://health-track-five-smoky.vercel.app

HealthTrack is a full-stack patient symptom-tracking application that turns individual notes into an organized, reviewable timeline. Patients can record symptom descriptions and severity, return to a chronological history, and review daily average-severity trends—making personal records easier to maintain and discuss with a healthcare professional. The application uses a React frontend, a FastAPI REST API, SQLAlchemy, and PostgreSQL/Neon, with JWT authentication protecting patient-specific operations.

[![React](https://img.shields.io/badge/React-UI-149eca)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-build-646cff)](https://vite.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-REST_API-009688)](https://fastapi.tiangolo.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-database-4169e1)](https://www.postgresql.org/)
[![Pytest](https://img.shields.io/badge/Pytest-tests-0a9edc)](https://pytest.org/)

## Table of contents

- [Project overview](#project-overview)
- [Key features](#key-features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [User journey](#user-journey)
- [Project structure](#project-structure)
- [Authentication and application workflow](#authentication-and-application-workflow)
- [API endpoints](#api-endpoints)
- [Database design](#database-design)
- [Validation, security, and errors](#validation-security-and-errors)
- [Windows installation and local setup](#windows-installation-and-local-setup)
- [Environment variables](#environment-variables)
- [Run the application](#run-the-application)
- [Testing and verified results](#testing-and-verified-results)
- [Technical decisions and limitations](#technical-decisions-and-limitations)
- [AI usage disclosure](#ai-usage-disclosure)
- [Future improvements](#future-improvements)
- [Disclaimer](#disclaimer)

## Project overview

Keeping a consistent record of symptoms can be difficult when notes are scattered or severity is not tracked over time. HealthTrack brings these entries together so a patient can review what they recorded, when they recorded it, and how daily average severity changes over the most recent 30 days. This supports personal record-keeping; it does not assess or interpret symptoms.

The application is a personal tracking tool. It does not connect patients with clinicians, interpret symptoms, or provide medical advice.

## Key features

- Patient registration and login with bearer-token authentication.
- Symptom entries with a description, integer severity rating from 1 to 10, and server-generated timestamp.
- Patient-specific symptom history, ordered chronologically.
- Daily average severity analytics over the most recent 30 days.
- Dashboard visualizations for symptom history and analytics.
- API authorization that restricts patient-specific records to the authenticated patient.
- PostgreSQL support, including Neon-hosted PostgreSQL; backend tests use SQLite.

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | React, Vite, React Router, Axios, Recharts |
| Backend | Python, FastAPI, Uvicorn |
| Database | PostgreSQL (including Neon), SQLAlchemy ORM; SQLite for backend tests |
| Authentication | JWT (`python-jose`), Passlib, bcrypt password hashing |
| Validation and configuration | Pydantic, `python-dotenv`, FastAPI dependency injection |
| Testing and checks | Pytest, HTTPX, ESLint, Vite production build |

## Architecture

The browser communicates with the REST API; it does not connect directly to the database. The API validates requests, applies authentication and patient-ownership checks, and uses SQLAlchemy to read and write records.

```mermaid
flowchart LR
    subgraph Browser
        Patient[Patient]
        UI[React + Vite frontend]
        Token[(JWT in browser localStorage)]
        Patient --> UI
        UI -->|Store token after login| Token
        Token -->|Bearer token on protected requests| UI
    end

    UI -->|Register, login, symptom and analytics requests| API[FastAPI REST API]
    API -->|Validate request and authorize patient| Routes[FastAPI routes and Pydantic schemas]
    Routes -->|Protected data operations| ORM[SQLAlchemy ORM]
    Routes --> Auth[JWT and bcrypt authentication helpers]
    Auth -->|Account lookups and password hashes| ORM
    ORM -->|SQL queries| DB[(PostgreSQL / Neon)]
    Auth -->|Issue JWT after successful login| UI

    subgraph Tests
        Pytest[Pytest + HTTPX TestClient] --> TestAPI[FastAPI application]
        TestAPI --> TestORM[SQLAlchemy test session]
        TestORM --> TestDB[(Isolated SQLite test database)]
    end
```

## User journey

1. A patient opens HealthTrack and registers or signs in.
2. The patient records a symptom description and selects a severity rating.
3. The backend validates the entry and associates it with the authenticated patient's account.
4. The dashboard loads the patient's history and daily analytics, allowing them to review entries in chronological order and inspect recent trends.
5. After a page refresh, the frontend uses its stored token to restore the session and reload the patient's saved records.

## Project structure

```text
Health-Track/
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   │   ├── auth.py
│   │   │   ├── symptoms.py
│   │   │   └── analytics.py
│   │   ├── auth.py
│   │   ├── crud.py
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models.py
│   │   └── schemas.py
│   ├── tests/
│   │   ├── conftest.py
│   │   └── test_api.py
│   ├── .env.example
│   ├── API_USAGE_GUIDE.txt
│   └── requirements.txt
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── animations/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── services/
│   ├── .env.example
│   ├── FRONTEND_GUIDE.txt
│   ├── package.json
│   └── package-lock.json
├── .gitattributes
├── .gitignore
├── LICENSE
└── README.md
```

## Authentication and application workflow

1. A patient registers through `POST /api/auth/register`. The API validates the submitted fields, hashes the password, creates a patient account, and returns a generated patient ID.
2. The patient logs in through `POST /api/auth/login` with form-encoded username and password. On successful authentication, the API issues a JWT access token.
3. The frontend stores the token in browser `localStorage` and attaches it as `Authorization: Bearer <token>` to protected API requests.
4. The API validates the token and resolves the active user. Symptom creation associates the entry with that user's patient ID; patient-specific reads reject requests for another patient's ID.
5. The dashboard requests the authenticated patient's chronological symptom history and daily analytics.

## API endpoints

Paths are relative to `http://localhost:8000`. Protected endpoints require `Authorization: Bearer <token>`. Login accepts form-encoded data; other request bodies use JSON.

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/` | Public | API welcome information and documentation paths. |
| `GET` | `/api/health` | Public | Reports application and database health. |
| `POST` | `/api/auth/register` | Public | Creates a patient account; returns the user profile and generated patient ID. |
| `POST` | `/api/auth/login` | Public | Authenticates a user and returns a JWT bearer token. |
| `GET` | `/api/auth/me` | Authenticated | Returns the current user's profile. |
| `POST` | `/api/symptoms` | Authenticated | Creates a symptom entry for the current patient. |
| `GET` | `/api/symptoms/my-history` | Authenticated | Returns the current patient's symptom entries in chronological order. |
| `GET` | `/api/symptoms/{patient_id}` | Authenticated, own patient ID only | Returns that patient's symptom history; another patient's ID is forbidden. |
| `GET` | `/api/analytics/my-analytics` | Authenticated | Returns daily average severity for the current patient over the last 30 days. |
| `GET` | `/api/analytics/{patient_id}` | Authenticated, own patient ID only | Returns daily analytics for that patient over the last 30 days. |

FastAPI's interactive API documentation is available at `/docs`; ReDoc is available at `/redoc` when the backend is running.

## Database design

SQLAlchemy defines two tables. Tables are created from model metadata when the API starts; the project does not currently use a migration framework.

| Table | Purpose | Important columns |
|---|---|---|
| `users` | Patient account and authentication data. | `id` (UUID primary key), unique `email` and `username`, `full_name`, `hashed_password`, unique generated `patient_id`, `is_active`, `created_at`. |
| `symptom_logs` | Timestamped symptom entries associated with a patient ID. | `id` (UUID primary key), indexed `patient_id`, `symptom_description`, integer `severity`, `timestamp`. A composite index supports patient-and-time queries. |

Symptom history is ordered by timestamp ascending, with record ID as a tie-breaker. Analytics group entries by date, calculate the average severity, and round the result to two decimal places. The `symptom_logs.patient_id` association is stored as a value; the current model does not declare a database foreign-key constraint to `users`.

## Validation, security, and errors

- Pydantic request schemas validate required user fields and symptom data. Usernames are limited to 3–50 characters, passwords must be at least 6 characters, and symptom descriptions cannot be blank or whitespace-only.
- Symptom severity must be an integer from 1 through 10; decimal values and booleans are rejected.
- Passwords are stored as bcrypt hashes through Passlib; plaintext passwords are not stored.
- The backend requires a configured `SECRET_KEY` to issue and validate JWTs. Tokens expire after 30 minutes by default.
- Authenticated requests resolve the current active user. Patient-specific reads compare the requested patient ID with the authenticated user's ID and return `403` for a mismatch.
- Common responses include `401` for invalid/missing authentication, `403` for forbidden patient access, and `422` for request validation errors. The API also returns `400` for duplicate account details and generic `500` responses for selected unexpected route errors.
- CORS origins are configurable through `CORS_ORIGINS`. Never put backend secrets in frontend `VITE_` variables: Vite variables are delivered to the browser.

## Windows installation and local setup

### Prerequisites

- Python 3.12 was used for the verified backend test run. Install a Python version compatible with the pinned packages in `backend/requirements.txt`.
- Node.js and npm compatible with the Vite version in `frontend/package-lock.json`.
- A PostgreSQL database for PostgreSQL/Neon-backed local use. The backend also supports SQLite.

Clone the repository, then create the backend environment in PowerShell:

```powershell
git clone https://github.com/Reddiah16/Health-Track.git
cd .\Health-Track\backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend\.env` locally. Set `DATABASE_URL` to your PostgreSQL/Neon connection string, or use `sqlite:///./healthtrack.db` for a local SQLite database. Set `SECRET_KEY` to a new random value; never commit the resulting `.env` file.

In another PowerShell terminal, change to the directory containing the clone, then configure and install the frontend:

```powershell
cd .\Health-Track\frontend
npm ci
Copy-Item .env.example .env
```

The frontend defaults to the API at `http://localhost:8000`. If the API uses another address, change `VITE_API_BASE_URL` in `frontend\.env`.

## Environment variables

The checked-in example files are templates. Copy them to `.env` files for local use and replace placeholders as appropriate.

### Backend (`backend/.env`)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | SQLAlchemy database URL. Example formats are shown in `backend/.env.example`; use your own private PostgreSQL/Neon credentials or a local SQLite URL. |
| `SECRET_KEY` | Required private signing key for JWTs. Generate a unique value locally. |
| `ALGORITHM` | JWT signing algorithm; defaults to `HS256`. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT lifetime in minutes; defaults to `30`. |
| `CORS_ORIGINS` | Comma-separated frontend origins allowed by CORS. |
| `APP_NAME`, `APP_VERSION` | API title and reported version. |
| `DEBUG`, `ENVIRONMENT`, `HOST`, `PORT` | Application and server settings in the example configuration. |

Generate a signing key locally from the backend directory:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

### Frontend (`frontend/.env`)

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Backend base URL, normally `http://localhost:8000` for local development. |

Frontend environment variables are public at runtime. Do not place database passwords, JWT signing keys, or other private credentials in them.

## Run the application

Start the backend from `backend` with its virtual environment active:

```powershell
python -m uvicorn app.main:app --reload
```

Start the frontend from `frontend` in a separate terminal:

```powershell
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`. The API is available at `http://localhost:8000`, with interactive documentation at `http://localhost:8000/docs`. The browser communicates with the API; it does not connect directly to PostgreSQL.

## Testing and verified results

Run backend tests from `backend` with the backend virtual environment active:

```powershell
python -m pytest
```

The tests use Pytest, HTTPX `TestClient`, and a SQLite test database configured in `backend/tests/conftest.py`; they do not require a Neon connection.

Run frontend checks from `frontend`:

```powershell
npm run lint
npm run build
```

### Automated checks

**Verified locally for this documentation update:**

| Check | Result |
|---|---|
| Backend tests (`python -m pytest`) | **23 passed**; 50 deprecation warnings from the existing dependency/framework stack. |
| Frontend ESLint (`npm run lint`) | **Passed**, zero errors. |
| Vite production build (`npm run build`) | **Passed**. Vite reported a large generated JavaScript chunk and a direct `eval` warning originating in the Lottie dependency. |
| Live PostgreSQL/Neon end-to-end verification | **Not performed** during this final automated validation. |

The 23 Pytest cases are automated backend tests using SQLite. The manual checks below are separate and are not included in that test count. The automated test run did not exercise a live PostgreSQL/Neon end-to-end flow.

### Manual checks (reported by the project owner)

The following checks were performed manually and are reported separately from the automated test suite. They were not rerun as part of this documentation-only update.

| Manual check | Reported result |
|---|---|
| Create a symptom entry | Symptom creation was checked in the application. |
| Reject an empty description | Empty symptom descriptions were rejected. |
| Validate severity boundaries | Severity boundary validation was checked. |
| Create multiple records and review their order | Multiple records and chronological sorting were checked. |
| Refresh persistence | Saved records remained available after refreshing the page. |
| Backend failure handling and recovery | Application behavior during a backend failure and after recovery was checked. |
| Neon record visibility | A created record was confirmed visible in Neon. |

The Neon visibility check is a manually reported observation; it is distinct from the final automated validation, which did not run a live Neon end-to-end test.

## Technical decisions and limitations

- FastAPI keeps database access and authentication on the backend; SQLAlchemy supports PostgreSQL and SQLite.
- SQLite is used by the automated API tests so those tests do not depend on a hosted database.
- Table creation currently uses SQLAlchemy metadata at application startup; schema evolution is not managed by migrations.
- The registration schema checks that the email value has a minimum length but does not apply dedicated email-format validation.
- The current minimum password length is six characters. There is no password reset or email-verification flow documented by the current API.
- JWTs are stored in browser `localStorage`. This is a simple client-side approach, but it requires careful protection against cross-site scripting; it is not equivalent to an `HttpOnly` cookie.
- Automated tests cover the backend API using SQLite. The final validation did not exercise a live PostgreSQL/Neon service.
- The current API is a project-scale implementation and does not claim production readiness, clinical suitability, or regulatory compliance.

## AI usage disclosure

**ChatGPT (OpenAI)** and **GitHub Copilot in Visual Studio Code** assisted with project planning, implementation suggestions, debugging, validation ideas, code review, and documentation.

AI assistance is distinct from human review and verification. The project author remains responsible for reviewing suggestions and deciding what to keep. The automated test, lint, and build results above come from locally run commands; they were not inferred from AI output. Manual checks are identified separately and reported by the project owner. No live PostgreSQL/Neon end-to-end run is claimed for the final automated validation, and this disclosure does not claim that AI independently tested the application.

## Future improvements

- Add Alembic migrations and a declared foreign-key relationship for symptom ownership.
- Strengthen account security with a higher password policy, email verification, password reset, and login rate limiting.
- Consider secure `HttpOnly` cookie-based session handling and a documented token refresh strategy.
- Add dedicated email-format validation and expand API contract and frontend end-to-end tests.
- Add pagination and data export/retention controls for symptom history.
- Improve accessibility checks and split large frontend bundles where appropriate.

## Disclaimer

HealthTrack is for personal symptom tracking and educational purposes only. It is **not** a medical diagnosis, treatment recommendation, or emergency-care service. Do not use it as a substitute for advice from a qualified healthcare professional. For urgent or emergency symptoms, contact local emergency services or seek immediate professional care.
