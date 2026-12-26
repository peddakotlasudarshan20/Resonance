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
- Suggestions that find people whose skills complete yours, and say why
- Collaboration requests, and a private workspace with chat once someone accepts
- Projects with a team, eleven research stages, and evidence required for the last three
- Workspaces for companies, universities and laboratories: invitations, roles, verification
- A 3D interface that can be installed as an app from the browser, and lists that refresh themselves every 10 to 30 seconds (an open chat every 2.5)
- An administration area with invitations, authenticator codes, suspension, appeals, figures and a tamper-evident log

Files, publications, communities, the feed, opportunities, company alerts and offline use are not built yet.

## Put it online

The API and its database run on Render, the website on Vercel, and sign-in on your own Firebase project.

1. **Firebase.** Create a project and a web app. Under Authentication, turn on Email/Password and Google. Under Project settings > Service accounts, generate a private key and keep it out of Git.
2. **Render.** Choose New > Blueprint and pick this repository; `render.yaml` describes the rest. Enter `FIREBASE_PROJECT_ID` and `WEB_ORIGIN`, and upload the private key as a Secret File named `firebase.json`.
3. **Vercel.** Import this repository with `apps/web` as the root directory. Set `NEXT_PUBLIC_API_URL` to the Render address, `NEXT_PUBLIC_SITE_URL` to the Vercel address, and the `NEXT_PUBLIC_FIREBASE_*` values from step 1. Leave out `NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR`.
4. Add the Vercel domain under Firebase Authentication > Settings > Authorized domains, and make sure `WEB_ORIGIN` on Render matches it exactly.

Render's free plan sleeps when idle, so the first request can take a minute, and its free database expires after 30 days. Choose paid plans before real members join.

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
