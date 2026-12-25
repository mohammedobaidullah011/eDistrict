# Smart e-District backend

Smart e-District includes a static JavaScript frontend connected to a modular Django REST Framework API. It uses email-based accounts, JWT authentication, department and district scoped authorization, a PostgreSQL-ready data model, private versioned uploads, transactional application workflows, reporting, and OpenAPI docs.

## Requirements and local setup

- Python 3.12 or newer (the checked environment used Python 3.14)
- PostgreSQL for shared/deployed environments
- Redis and Celery worker/beat processes for scheduled SLA monitoring

Install dependencies into a virtual environment and configure environment values:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `.env` and set a random `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, and a PostgreSQL `DATABASE_URL` for the target database. For plain-HTTP local development, set `DJANGO_DEBUG=True` and `DJANGO_SECURE_SSL_REDIRECT=False`; production must use `DJANGO_DEBUG=False` and HTTPS. No database credentials are supplied by the project. If `DATABASE_URL` is unset, SQLite is selected for local checks and tests only. Never use that fallback for production. Production startup fails if `DJANGO_SECRET_KEY` is missing.

Apply migrations, create the initial privileged account, and run the API:

```powershell
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

`createsuperuser` prompts for an email and password; it creates the initial `super_admin`. Public registration always creates a `citizen`; only an authorized admin can assign staff roles.

API docs: `http://127.0.0.1:8000/api/docs/` (Swagger), `/api/redoc/`, and `/api/schema/`.

## Telangana LGD directory

The catalog app supports the LGD state, district, subdistrict, development block, village, rural and urban local-body, and ward records. After applying migrations, import the official PDF exports supplied for Telangana:

```powershell
python manage.py migrate
python manage.py import_lgd_pdfs .\downloadDir2026_12_21_22_16_49_738 --dry-run
python manage.py import_lgd_pdfs .\downloadDir2026_12_21_22_16_49_738
```

The importer validates report references and prints record totals before writing. Urban local bodies without a district or uniquely matching subdistrict relationship in the supplied reports are retained with a null district rather than assigned an inferred district. The reports are a dated LGD snapshot; rerun the import with newer exports to refresh it.

## Telangana service catalogue

After creating the service records, run `python manage.py configure_telanganaservices` to populate issuer, official-source, eligibility, procedure, availability, and document guidance. It adds application fields only to services with no existing form. Requirements, fees, and timelines can vary by authority; citizens are directed to the linked official source for confirmation. Run `python manage.py notify_open_applications` to idempotently backfill staff notifications for existing open applications; new submissions and assignments notify staff automatically.

## Run the frontend

The static frontend is served by Django's development server when `DJANGO_DEBUG=True`; no separate frontend server is needed. Start Django with `python manage.py runserver` and open `http://127.0.0.1:8000/`. Frontend files are served from `frontend/`, while the Django admin and API retain their `/admin/` and `/api/` routes. The API client defaults to `http://127.0.0.1:8000/api/v1`; deployments can override this by defining `window.EDISTRICT_API_BASE` before `api.js` loads. An empty database has no service catalogue, so create districts, departments, and services through the admin API or Django admin before testing application submissions.

For SLA tasks, start a Redis broker and run both processes:

```powershell
celery -A config worker -l INFO --pool=solo
celery -A config beat -l INFO
```

SLA due dates count weekdays; configure a jurisdiction-specific holiday calendar before relying on government SLA dates. The scheduled monitor writes warning/escalation history and notifications; it does not automatically approve, reject, or reassign a case.

## API conventions

All application APIs are under `/api/v1/`. JSON requests use `Content-Type: application/json`, except multipart document uploads. Authenticated requests use `Authorization: Bearer <access-token>`. Paginated collection endpoints use page-number pagination (`page`); searchable resources expose DRF `search`, selected resources support exact-match filters and ordering. Never publish `private_media/` through a static or public media server.

### Routes

| Area | Routes |
| --- | --- |
| Authentication | `POST auth/register/`, `POST auth/login/`, `POST auth/refresh/`, `POST auth/logout/`, `GET/PATCH auth/me/` |
| Staff accounts | `GET admin/users/`, `GET/PATCH admin/users/{id}/` |
| Public catalog | `GET services/`, `GET services/{id}/form/`, `GET departments/`, `GET districts/`, and LGD routes under `GET lgd/states/`, `lgd/subdistricts/`, `lgd/blocks/`, `lgd/villages/`, `lgd/rural-local-bodies/`, `lgd/urban-local-bodies/`, `lgd/wards/`, and `lgd/urban-ward-coverage/` |
| Catalog administration | `GET/POST admin/services/`, `GET/PATCH admin/services/{id}/`, `GET/PUT admin/services/{id}/form/`; `GET/POST admin/departments/`, `GET/PATCH admin/departments/{id}/`; equivalent `admin/districts/`; `GET/POST admin/sla-policies/`, `GET/PATCH/DELETE admin/sla-policies/{id}/` |
| Citizen applications | `GET applications/`, `GET applications/history/`, `GET/POST applications/drafts/`, `GET/PATCH applications/{id}/`, `POST applications/{id}/submit/`, `POST applications/{id}/withdraw/`, `GET applications/{id}/history/` |
| Officer workflow | `GET officer/applications/`; `POST officer/applications/{id}/assign/`, `/forward/`, `/correction/`, `/approve/`, `/reject/` |
| Documents | `GET/POST documents/`, `GET documents/{id}/download/`, `POST documents/{id}/verify/` |
| Certificates | `POST applications/{id}/certificate/issue/`, `GET certificates/{id}/download/`, public `GET certificates/verify/{token}/` |
| Grievances | `GET/POST grievances/`, `GET/PATCH grievances/{id}/` |
| Notifications | `GET notifications/`, `POST notifications/{id}/read/`, `POST notifications/read-all/` |
| Analytics and audit | `GET analytics/summary/`, `GET analytics/export.csv`, `GET audit-logs/` |
| Public content | `GET faqs/`, `GET announcements/`; admin routes under `admin/faqs/` and `admin/announcements/` |

Admin catalog, content, and analytics endpoints require an appropriate administrative role. Application, grievance, document, and certificate queries are scoped to the citizen or the caller's permitted department/district. Officer workflow transitions are validated server-side in database transactions and recorded in immutable application history and audit logs.

### Draft submission and document handling

Create a draft with `{"service_id": 12, "form_data": {"name": "..."}}`, then upload any required document fields using multipart fields `application`, `field_key`, and `file`. Service form fields define input type, requiredness, options, validation, and conditional visibility. Incomplete drafts are allowed; submission validates required fields and required uploads. Required documents must be verified before an officer can approve the application.

Document uploads accept PDF, JPEG, or PNG content with matching file signatures and a configurable size limit. Each upload creates an immutable version. API responses contain an authenticated download endpoint, never a storage URL. The download view checks ownership or staff scope and serves files with private/no-store headers.

### Demo certificates

Certificate generation and QR verification are intentionally demo-only. Every generated PDF and verification response says **“DEMO DOCUMENT – NOT A LEGALLY VALID GOVERNMENT CERTIFICATE”**. The public verification endpoint returns no applicant name or contact information. Do not treat generated certificates as official documents.

## Environment variables

See `.env.example` for the complete variable list. Important settings:

- `DATABASE_URL`: PostgreSQL connection URL; when omitted, SQLite is used only for local development and tests.
- `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`: core Django configuration.
- `MEDIA_ROOT`, `MEDIA_MAX_UPLOAD_MB`: private document storage root and maximum upload size.
- `CORS_ALLOWED_ORIGINS`: explicit trusted browser origins (empty by default).
- `CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND`: task infrastructure.

## Validation

```powershell
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test
```


