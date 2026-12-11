# Contact Management System

A complete full-stack contact management mini-project with a **React** frontend, a **Java Spring Boot** REST backend and a **MySQL** database. Every contact, statistic, search result and category count is loaded from MySQL through the Java API — there is no mock contact data and no `localStorage` contact store.

> **Prototype-ready, not UI-only.** All CRUD buttons, forms, search, sorting, pagination, duplicate detection, category filtering, dashboard cards and vCard import/export are wired to real REST endpoints.

---

## 1. Problem statement

Paper address books, notes and unvalidated spreadsheets make it difficult to find contacts quickly, keep numbers and emails valid, update details safely, or recover information. This project provides a central, validated, persistent address book with a modern dashboard.

---

## 2. Technology stack

| Layer | Technology |
|---|---|
| Presentation | React 18, Vite, React Router, Axios, Lucide icons, custom responsive CSS |
| Business logic | Java 17, Spring Boot 3.4, Spring Web, Spring Data JPA, Hibernate, Bean Validation |
| Persistence | MySQL 8 (`contact_management_db`) |
| Build | Maven |
| Testing | JUnit 5, Spring Boot Test, MockMvc, H2 in-memory test database |

Architecture:

```
React UI (presentation)
    │  Axios / REST JSON
    ▼
Spring Boot Controller → Service → Repository (business logic)
    │  Spring Data JPA / Hibernate
    ▼
MySQL contact_management_db (persistence)
```

---

## 3. Features implemented

### Core features
- **Add contact** — auto-generated contact ID, validation, success/error toasts, duplicate prevention.
- **View all contacts** — live table from MySQL, pagination, sorting by name/ID, empty state.
- **Search** — partial and case-insensitive search across name, mobile number and email; clear-search.
- **Edit contact** — pre-filled form, selective updates (blank fields keep the stored value), validation, duplicate checks, success notification.
- **Delete contact** — details shown before deletion, confirmation dialog with Yes/Cancel, immediate list refresh.

### Enhancements
- **Duplicate detection** — checks mobile and email on the client before saving, on direct API saves, and at the database constraint level. The dialog shows the existing matching contact so the user can review it instead.
- **Categories** — Family, Friends, College, Faculty, Workplace, Others; category picker, editing, counts and filtering.
- **vCard backup/restore** — export all contacts or one contact as `.vcf`; import `.vcf` files with a report of imported, duplicate and invalid entries.
- **Dashboard** — total contacts, Family/Friends/College counts, live category distribution, recently added, recently updated, quick add and quick search.
- **Responsive UI** — collapsible sidebar, mobile drawer, mobile contact cards, professional dialogs, loading skeletons, empty states and error states.

---

## 4. Folder structure

```
contact management system/
├── backend/                              # Java Spring Boot project
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/contactmanager/
│       │   │   ├── ContactManagementApplication.java
│       │   │   ├── model/
│       │   │   │   ├── Contact.java
│       │   │   │   └── ContactCategory.java
│       │   │   ├── repository/
│       │   │   │   └── ContactRepository.java
│       │   │   ├── service/
│       │   │   │   └── ContactService.java
│       │   │   ├── controller/
│       │   │   │   ├── ContactController.java
│       │   │   │   ├── DashboardController.java
│       │   │   │   └── HealthController.java
│       │   │   ├── dto/                  # Request/response records
│       │   │   ├── exception/            # Custom exceptions + @RestControllerAdvice
│       │   │   └── config/
│       │   │       └── CorsConfig.java
│       │   └── resources/
│       │       ├── application.properties        # MySQL configuration (default)
│       │       └── application-demo.properties   # Optional H2 demo profile
│       └── test/
│           ├── java/com/contactmanager/
│           │   ├── ContactServiceIntegrationTest.java
│           │   └── ContactApiIntegrationTest.java
│           └── resources/application-test.properties
├── frontend/                             # React + Vite project
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css                     # Full design system + responsive rules
│       ├── api/client.js                 # Axios API client
│       ├── components/                   # Layout, table, forms, dialogs, toasts…
│       ├── pages/                        # Dashboard, Contacts, Add/Edit, Search…
│       └── utils/                        # Categories, formatting helpers
├── database/
│   └── schema.sql                        # MySQL database + contacts table
├── .gitignore
└── README.md
```

---

## 5. Database design

Database: `contact_management_db`  
Table: `contacts`

| Column | Type | Constraints |
|---|---|---|
| `id` | BIGINT | primary key, auto-increment |
| `name` | VARCHAR(100) | not null |
| `mobile_number` | VARCHAR(10) | not null, unique |
| `email` | VARCHAR(150) | not null, unique |
| `category` | VARCHAR(20) | not null, enum name |
| `created_at` | DATETIME(6) | not null, set on insert |
| `updated_at` | DATETIME(6) | not null, updated on edit |

Indexes: name, category, created_at, updated_at. Unique constraints on mobile number and email prevent duplicates at the database level.

Run the schema:

```sql
SOURCE database/schema.sql;
```

or open `database/schema.sql` in MySQL Workbench and execute it. Hibernate `spring.jpa.hibernate.ddl-auto=update` can also create the table automatically.

---

## 6. Prerequisites

- **Java 17 or 21** (the project targets Java 17 and runs on newer JDKs)
- **Maven 3.9+** — or use the included Maven wrapper (`mvnw` / `mvnw.cmd`), which needs no global Maven install
- **Node.js 18+** and npm
- **MySQL 8** running locally
- VS Code (with Extension Pack for Java) or IntelliJ IDEA

Verify:

```bash
java -version
mvn -version
node -v
npm -v
mysql --version
```

---

## 7. MySQL setup

1. Start the MySQL server.
2. Create the database and table:

```bash
mysql -u root -p < database/schema.sql
```

If you prefer MySQL Workbench, execute the contents of `database/schema.sql`.

3. Configure credentials through environment variables (no credentials are committed):

**PowerShell (Windows)**

```powershell
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your-mysql-password"
# Optional, if your database is not on the default port/URL:
$env:DB_URL="jdbc:mysql://localhost:3306/contact_management_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC&characterEncoding=UTF-8"
```

**macOS / Linux**

```bash
export DB_USERNAME=root
export DB_PASSWORD=your-mysql-password
```

`application.properties` reads `DB_URL`, `DB_USERNAME` and `DB_PASSWORD`. The default URL is `jdbc:mysql://localhost:3306/contact_management_db`.

---

## 8. Run the backend

Using the Maven wrapper (recommended, no global Maven needed):

```powershell
# Windows
cd backend
.\mvnw.cmd spring-boot:run
```

```bash
# macOS / Linux
cd backend
./mvnw spring-boot:run
```

If you already have Maven installed, `mvn spring-boot:run` works the same way.

The API starts on **http://localhost:8080**. Check it in a browser or terminal:

```bash
curl http://localhost:8080/api/health
```

Or build a jar:

```bash
./mvnw clean package        # Windows: .\mvnw.cmd clean package
java -jar target/contact-management-system-1.0.0.jar
```

### Optional demo mode (no MySQL installation)

An H2 file database profile is included **only** for quickly previewing the running app on a machine without MySQL. It is a real JPA database and data survives restarts, but the required/default deployment uses MySQL.

```bash
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=demo
# Windows: .\mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=demo
```

Demo data is stored in `backend/data/contact_management_demo.mv.db`.

---

## 9. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**.

The Vite dev server proxies `/api` to `http://localhost:8080`, so the default setup needs no `.env` file. To point at another API host, copy `frontend/.env.example` to `frontend/.env` and set:

```
VITE_API_BASE_URL=http://localhost:8080/api
```

Production build:

```bash
npm run build
npm run preview
```

The generated `dist/` can be served by any static host; keep the API CORS origin list updated in `app.cors.allowed-origins`.

---

## 10. REST API endpoints

Base URL: `http://localhost:8080/api`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/contacts?page=0&size=8&q=&category=&sortBy=createdAt&sortDir=desc` | Paginated contacts, optional search/category |
| GET | `/contacts/search?q=aarav&category=FRIENDS&page=0&size=10` | Search name/mobile/email (partial, case-insensitive) |
| GET | `/contacts/{id}` | Get one contact |
| POST | `/contacts` | Create contact (`201 Created`) |
| PUT | `/contacts/{id}` | Partial update (blank fields preserved) |
| DELETE | `/contacts/{id}` | Delete contact |
| GET | `/contacts/check-duplicate?mobileNumber=&email=&excludeId=` | Duplicate pre-check |
| GET | `/contacts/export` | Export all contacts as `.vcf` |
| GET | `/contacts/{id}/export` | Export one contact as `.vcf` |
| POST | `/contacts/import` | Import multipart `file` (`text/vcard` / `.vcf`) |
| GET | `/dashboard/stats` | Live dashboard statistics and recent lists |
| GET | `/categories` | Six categories with live counts |
| GET | `/health` | API + database health and contact count |

### Create request

```json
{
  "name": "Aarav Sharma",
  "mobileNumber": "9876543210",
  "email": "aarav@example.com",
  "category": "FAMILY"
}
```

### Success response

```json
{
  "success": true,
  "message": "Contact added successfully.",
  "data": {
    "id": 1,
    "name": "Aarav Sharma",
    "mobileNumber": "9876543210",
    "email": "aarav@example.com",
    "category": "FAMILY",
    "categoryLabel": "Family",
    "createdAt": "2026-12-11T10:30:00Z",
    "updatedAt": "2026-12-11T10:30:00Z"
  },
  "timestamp": "2026-12-11T10:30:00Z"
}
```

### Duplicate response (`409 Conflict`)

```json
{
  "status": 409,
  "error": "Conflict",
  "message": "A contact with the same mobile number or email address already exists. Conflicting: mobile number 9876543210.",
  "path": "/api/contacts",
  "conflictingContacts": [
    {
      "id": 1,
      "name": "Aarav Sharma",
      "mobileNumber": "9876543210",
      "email": "aarav@example.com",
      "category": "FAMILY",
      "categoryLabel": "Family"
    }
  ]
}
```

### Validation response (`400 Bad Request`)

```json
{
  "status": 400,
  "error": "Validation Failed",
  "message": "Please correct the highlighted fields.",
  "fieldErrors": {
    "mobileNumber": "Mobile number must contain exactly 10 digits",
    "email": "Enter a valid email address"
  }
}
```

Status codes used: `200` success, `201` created, `400` validation/bad request, `404` not found, `409` duplicate, `413` upload too large, `500` safe generic error.

---

## 11. Validation and security

- Bean Validation on request DTOs (`@NotBlank`, `@Size`, `@Pattern`, `@Email`, `@NotNull`), plus service-level validation for imports and partial updates.
- Mobile: exactly 10 digits. Email: valid format, normalized to lowercase. Name: 2–100 letters/spaces/`.`/`'`/`-`.
- Duplicate prevention on mobile number and email via service checks + database unique constraints.
- JPA parameterized queries and Spring Data methods, reducing SQL injection risk.
- CORS configured for the React dev server via `CorsConfig` and `app.cors.allowed-origins`.
- Database credentials are environment variables, never hard-coded in Java or committed config.
- `@RestControllerAdvice` converts errors into safe JSON and hides stack traces/internal messages.
- No destructive reset endpoint; deletion always requires explicit confirmation in the UI.
- Contact data is never stored in `localStorage`; only the sidebar collapse preference is.

---

## 12. Testing

Automated tests run against an **isolated in-memory H2 database in MySQL compatibility mode** (never against your real MySQL data):

```bash
cd backend
./mvnw test            # Windows: .\mvnw.cmd test
```

The suite covers:
- creating valid contacts and generated IDs
- invalid mobile and email validation
- duplicate mobile/email detection (service and REST 409)
- duplicate pre-check with `excludeId`
- partial updates preserving blank fields
- name/mobile/email partial case-insensitive search
- category filtering
- pagination, sorting and empty search results
- delete + subsequent 404
- live dashboard statistics and category counts
- vCard export and re-import
- import of mixed valid/duplicate/invalid entries
- health endpoint and safe error responses
- database persistence at the JPA level

### Manual test checklist

1. Start MySQL, run the backend, start the frontend.
2. Add a valid contact → redirected to its details page with contact ID.
3. Try a 5-digit mobile or malformed email → inline field errors; nothing saved.
4. Add the same mobile or email again → duplicate dialog shows the existing contact; cancel/review.
5. Go to **All Contacts** → table loads from MySQL; sort by name/ID; paginate.
6. Search a partial name, digits of a mobile and part of an email → matching results.
7. Search gibberish → clear "no matching contacts" state.
8. Edit a contact, leave a field blank → stored value is preserved.
9. Delete a contact → confirmation shows details before deleting.
10. Open **Categories** → counts update; filter each category.
11. Export vCards from **Settings**, delete a contact, import the `.vcf` → contact restored.
12. Restart Spring Boot, refresh the page → all contacts and statistics still exist.
13. Resize to mobile width → sidebar becomes a drawer and the table becomes cards.

---

## 13. Persistence check

The default profile uses:

```properties
spring.datasource.url=${DB_URL:jdbc:mysql://localhost:3306/contact_management_db?...}
spring.jpa.hibernate.ddl-auto=update
```

Every write goes through `ContactRepository` → Hibernate → MySQL. Restarting the Java process does not clear data. You can confirm the rows directly:

```sql
USE contact_management_db;
SELECT id, name, mobile_number, email, category, created_at, updated_at
FROM contacts
ORDER BY id DESC;
```

---

## 14. Troubleshooting

| Problem | Fix |
|---|---|
| Frontend shows “API offline” | Start Spring Boot on port 8080; check `http://localhost:8080/api/health`. |
| `Communications link failure` | MySQL is not running, or `DB_URL` points to the wrong host/port. |
| `Access denied for user` | Set `DB_USERNAME` and `DB_PASSWORD` in the same terminal that runs Maven. |
| CORS error | Add your frontend origin to `CORS_ALLOWED_ORIGINS` or `app.cors.allowed-origins`. |
| Port 8080 already in use | Stop the other process or set `server.port` in `application.properties`. |
| Vite API calls fail | Use `npm run dev` so the `/api` proxy applies, or set `VITE_API_BASE_URL`. |
| Duplicate warning appears | Open the existing contact, or change the mobile number/email. Duplicates are intentionally blocked. |
| Import says “no valid vCards” | Use a standard `.vcf` file; each entry needs `FN`, `TEL` and `EMAIL`. |

---

## 15. Project notes

- This is an academic mini-project prototype, but all data flows are real: React → REST → Java Controller → Service → JPA Repository → MySQL.
- H2 is used **only** for automated tests and the optional demo profile. The required runtime configuration is MySQL.
- The frontend uses a custom CSS design system (no UI framework) so it is easy to demonstrate and modify.
- All source code is included; no endpoint is mocked and no button is a placeholder.
