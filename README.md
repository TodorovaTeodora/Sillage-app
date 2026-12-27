# Sillage

A fragrance discovery MVP with a Java 21 / Spring Boot API and a React / TypeScript frontend. The default catalog comes from the 10ML Fragrance Index.

![Sillage home page](assets/sillage-home.png)

## Run locally

Start the API:

```powershell
Set-Location [path]
mvn spring-boot:run
```

In another terminal, start the frontend:

```powershell
Set-Location [path]
npm install
npm run dev
```

Open `http://localhost:5173`.

## Data providers

The frontend only talks to the local REST API, while the backend reads through `FragranceProvider`. By default, `TenMlFragranceProvider` follows the 10ML Fragrance Index cursor pagination to fetch up to 200 relevant records per search and retrieves detailed note pyramids for fragrance pages.

10ML requires visible linked attribution wherever its data appears. The UI includes the required credit:

`Data: 10ML Fragrance Index` → `https://10ml.com/perfume-api`

No API key is required. To use the original local sample catalog instead, start the backend with:

```powershell
mvn spring-boot:run "-Dspring-boot.run.arguments=--fragrance.provider=demo"
```

The application does not scrape Fragrantica.

## Images

Fragrance and note imagery is searched through Wikimedia Commons. Images are only displayed when the search result passes a strict relevance check and includes its source and license metadata. Every displayed Commons image includes author and license links; generated bottle and note visuals are used when no suitable licensed image is available.

Exact product photos can optionally come from the Perfume Click Awin feed. This integration is inactive until the publisher account has merchant approval and both variables are configured:

```powershell
$env:AWIN_PUBLISHER_ID = 'your-publisher-id'
$env:AWIN_API_TOKEN = 'your-secret-token'
```

Optional overrides are `AWIN_ADVERTISER_ID` (defaults to `6561`) and `AWIN_LOCALE` (defaults to `en_GB`). Awin images are used first; Commons and generated illustrations remain as fallbacks.

## Password reset email

Forgot Password uses a six-digit code that expires after 15 minutes. Configure an SMTP account through environment variables before starting the backend:

```powershell
$env:MAIL_HOST = 'smtp.example.com'
$env:MAIL_PORT = '587'
$env:MAIL_USERNAME = 'smtp-username'
$env:MAIL_PASSWORD = 'smtp-password'
$env:MAIL_FROM = 'no-reply@sillage.app'
```

`MAIL_SMTP_AUTH` and `MAIL_STARTTLS` default to `true`. SMTP credentials are read only from the environment and must not be committed.

## API

- `GET /api/fragrances`
- `GET /api/fragrances/{id}`
- `GET /api/fragrances/facets`

Search parameters: `query`, `manufacturer`, `note`, `fromYear`, and `toYear`.

## Automated tests

Run the Java backend integration tests:

```powershell
Set-Location backend
.\mvnw.cmd test
```

Run the Playwright API and browser tests:

```powershell
Set-Location frontend
npm run test:e2e
```

## Host for free

The repository is configured to run the React frontend and Spring Boot API as
one Docker web service on [Render](https://render.com/). Render supplies a free
HTTPS subdomain such as `https://sillage-app.onrender.com`.

User accounts, collections, and comments need persistent storage because a
free Render service loses local files whenever it restarts. Create a free
[Neon Postgres](https://neon.com/) project, then copy these values from its
connection details:

- `SPRING_DATASOURCE_URL`: the JDBC URL, for example
  `jdbc:postgresql://host/database?sslmode=require`
- `SPRING_DATASOURCE_USERNAME`: the database role
- `SPRING_DATASOURCE_PASSWORD`: the database password

Push the deployment files to GitHub, open the
[Render Dashboard](https://dashboard.render.com/), choose **New > Blueprint**,
connect this repository, and deploy its `render.yaml`. Render prompts for the
three database values and automatically redeploys future pushes.

Render's free web service sleeps after 15 minutes without traffic, so the first
request can take about a minute. SMTP port 587 is blocked on free services; if
password-reset email is enabled, use an email provider that supports another
port such as 2525 and set `MAIL_PORT` accordingly.
