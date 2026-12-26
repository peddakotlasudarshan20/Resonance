# Resonance

Connect Minds. Discover Knowledge. Build Together.

A platform where people with ideas find the skills they are missing. The website is Next.js, the API is Java and Spring Boot, data lives in PostgreSQL, and Firebase handles sign-in.

## Start it on your computer

You need [Node.js 24](https://nodejs.org), [JDK 25](https://adoptium.net) and [Docker Desktop](https://www.docker.com/products/docker-desktop/), with Docker running.

```bash
npm install
npm run setup
npm run dev
```

When it says "Resonance is running", open a second terminal in the same folder:

```bash
npm run demo
```

This creates the demo accounts and prints their logins. Then open http://localhost:3000/sign-in.

Staff accounts also need a 6-digit code. Print the current codes with:

```bash
npm run demo:code
```

Demo accounts exist only on your computer. The script refuses to run against a real project. No password is stored in this repository.

## What works today

- Joining with email or Google, email confirmation, password recovery, and a kind refusal for under-18s
- Profiles with several roles, and a separate privacy setting for each section
- Finding people by name, field and skill; blocking and reporting
- Workspaces for companies, universities and laboratories: invitations, roles, verification
- An administration area with invitations, authenticator codes, suspension, appeals, figures and a tamper-evident log

Matching, collaboration requests, chat, projects, files, communities and opportunities are not built yet. Nothing is deployed yet.

## Tests

```bash
cd services/api && ./gradlew test
```

```bash
cd apps/web && npm run typecheck && npm run lint && npm test
```

The browser tests need the site running with `npm run start:built` and the demo accounts:

```bash
cd apps/web && npm run e2e
```

## Where things are

| Folder | What it holds |
| --- | --- |
| `apps/web` | The website |
| `services/api` | The API and database migrations |
| `firebase` | Access rules and emulator settings |
| `scripts` | Local start, demo accounts, first owner |
| `docs` | The API description |

Every setting is explained in `.env.example`.
