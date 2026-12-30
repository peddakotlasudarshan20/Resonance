# Resonance

Connect Minds. Discover Knowledge. Build Together.

A platform where people with ideas find the skills they are missing. The website is Next.js, the API is Java and Spring Boot, and Supabase handles sign-in and holds the data.

## Start it on your computer

You need [Node.js 24](https://nodejs.org) and [JDK 25](https://adoptium.net).

```bash
npm install
npm run setup
npm run dev
```

There is one database, the live one, so what you change locally is real. Its address and password are read from `.resonance/api.env` in your home folder, never from this repository. The file needs `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `DATABASE_URL`, `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_SCHEMA` and `MFA_ENCRYPTION_KEY`.

## The first administrator

Join on the website and confirm your email address. Then run this once; it refuses to make a second owner:

```bash
npm run founder -- you@example.com
```

Open the administration area at `/staff` and set up an authenticator app when it asks.

## What works today

- Joining with email, email confirmation, password recovery, and a kind refusal for under-18s
- Profiles with several roles, and a separate privacy setting for each section
- An index of 17 fields, 358 topics and 455 skills, technologies and job roles, searchable the way people type
- Finding people by name, field and skill; blocking and reporting
- Suggestions that find people whose skills complete yours, and say why
- Collaboration requests that show where they stand on both sides, and a private workspace with chat once someone accepts
- Projects with a team, and stages that suit the kind of work: the development life cycle for software, theory to publication for research, and six more. Stages that make a claim need a link to evidence
- Workspaces for companies, universities and laboratories: invitations, roles, verification
- An interface that fits phones, tablets and computers and can be installed as an app from the browser, and lists that refresh themselves every 10 to 30 seconds (an open chat every 2.5)
- An administration area with invitations, authenticator codes, suspension, appeals, figures and a tamper-evident log

Files, publications, communities, the feed, opportunities, company alerts and offline use are not built yet.

## Where it runs

| Part | Where |
| --- | --- |
| Website | Vercel, project `resonance-connect`, from `apps/web` |
| API | Vercel, project `resonance-api`, from the `Dockerfile` in `services/api` |
| Sign-in and data | Supabase, project `resonance`, Mumbai |
| Files (not built yet) | Firebase, project `resonance-77beb` |

Deploy each one from its folder with `npx vercel deploy --prod`. The API applies new database migrations when it starts.

Deploy the API first, then the website: the website expects the newest database migrations.

If the website moves to another address, sign-in works there only after the address is added in two places: `WEB_ORIGIN` on the API, and Supabase > Authentication > URL Configuration > Redirect URLs.

Sign-in settings live in `supabase/config.jsonc`: preview with `npm run supabase:diff`, apply with `npm run supabase:push`. Supabase's built-in email reaches only the project's own team, about two messages an hour, so real members need an SMTP provider under Authentication > Emails.

The API's tables are in a private `resonance` schema, and Supabase's own data API is off. Keep it that way: the API is what checks who may see what.

## Tests

```bash
cd services/api && ./gradlew test
```

```bash
cd apps/web && npm run typecheck && npm run lint && npm test
```

The browser tests use a throwaway copy with its own empty database, which needs Docker and is erased when it stops. They never touch the live project.

```bash
npm run test:stack
```

Then, in a second terminal:

```bash
npm run demo && cd apps/web && npm run e2e
```

## Where things are

| Folder | What it holds |
| --- | --- |
| `apps/web` | The website |
| `services/api` | The API and database migrations |
| `firebase` | Access rules for files |
| `supabase` | Sign-in settings |
| `scripts` | Local start, test copy, first owner |
| `docs` | The API description |

Every setting is explained in `.env.example`.
