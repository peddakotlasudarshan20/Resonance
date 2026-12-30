# Resonance

**Connect Minds. Discover Knowledge. Build Together.**

Someone has the theory. Someone else has the lab. Resonance introduces people whose skills complete each other, in every field of knowledge, and gives them a private place to build what they could not build alone.

Website: https://resonance2k27.vercel.app

![Front page: grains scattered in space, with the headline "Find the person your idea is missing"](docs/screens/home.webp)

## Screens

These are screenshots of the real application. The people and projects in them are sample data.

| | |
| --- | --- |
| ![The grains gather into the figure of one field](docs/screens/figure.webp) **One field finds its figure.** The 3D story moves as you scroll. | ![Two fields join](docs/screens/two-fields.webp) **Two fields join.** Blue is what a person can do, orange is what they look for. |
| ![Home, with the feed and suggestions](docs/screens/feed.webp) **Home.** Questions, progress and opportunities from your fields. | ![People](docs/screens/people.webp) **People.** What each person can do and what they need. |
| ![Project with stages](docs/screens/project.webp) **Project.** Stages that suit the work, with evidence where a claim is made. | ![Workspace](docs/screens/workspace.webp) **Workspace.** Private chat, tasks, notes, files and voice notes. |
| ![Communities in the dark theme](docs/screens/communities-dark.webp) **Communities.** One for every field. | ![Opportunities in the dark theme](docs/screens/opportunities-dark.webp) **Opportunities.** Only from organisations that were checked. |

![Skill Circles](docs/screens/circles.webp)

![Sign in](docs/screens/sign-in.webp)

![Administration](docs/screens/administration-dark.webp)

![Home, workspace and opportunities on a phone](docs/screens/phone.webp)

## What it does

| Area | Features |
| --- | --- |
| Accounts | Google, email and password, or a code by email; a code by phone once a text-message service is connected; email confirmation, password recovery, data download, account deletion |
| Profiles | Several roles, skills, needs, publications, and separate privacy for each section |
| Matching | People whose skills complete yours, with the reason in plain words |
| Skill Circles | Finds three people who cannot swap skills in pairs but can as a ring. Each gives one skill and gets one. When all three say yes, a workspace opens with their promises as tasks |
| Projects | Eight kinds of work, each with its own stages. A stage that makes a claim needs a link to evidence. Related projects are pointed out to both sides |
| Workspaces | Chat, tasks, shared notes, files up to 4 MB, voice notes |
| Communities | Questions, discussions, progress and papers, with comments and "useful" marks |
| Opportunities | Internships, jobs, open problems, hackathons, conferences and training from verified organisations |
| Papers | Members' papers, reports and articles, searchable by title, author and topic |
| Industry | Verified companies hear about milestones in their fields, only if the team agrees |
| Meeting in person | A QR code for each member's profile |
| Search and notifications | One search over everything; one list of what needs you |
| Index | 17 fields, 358 topics and 455 skills, technologies and job roles |
| Administration | Verification, reports, appeals, suspensions, figures, and a tamper-evident audit log |
| Every device | Phone to desktop; light, dark and black-and-white themes; can be installed from the browser |

Not built yet: working together nearby without internet, native Android and iPhone apps, Hindi and Telugu, notifications by email or phone, and document checks through a government service.

## How it is built

```mermaid
flowchart LR
  B[Browser] --> V[Website<br/>Next.js on Vercel]
  B -->|sign in| S[Supabase Auth]
  B -->|requests with a sign-in token| A[API<br/>Spring Boot on Render]
  A -->|checks who may see what| D[(PostgreSQL<br/>on Supabase)]
```

| Part | Technology | Runs on |
| --- | --- | --- |
| Website | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Three.js | Vercel, project `resonance2k27` |
| API | Java 25, Spring Boot 4, Flyway | Render, service `resonance-api` |
| Database | PostgreSQL 17, private schema `resonance` | Supabase, project `resonance`, Mumbai |
| Sign-in | Supabase Auth with email and Google | Supabase |
| Optional | Firebase App Check against automated traffic | Firebase, project `resonance-77beb`, off by default |

The browser never talks to the database. Supabase's own data API is off, and the API decides who may see what.

## Settings

Real values never go into Git. `.env` files are ignored, and [`.env.example`](.env.example) explains every setting.

**Website (Vercel).** Nothing is required. The addresses and the publishable key are public by nature and are in `apps/web/src/lib/public-config.ts`.

**API (Render).** [`render.yaml`](render.yaml) sets everything except two secrets. Enter them in Render > `resonance-api` > Environment:

| Name | Value |
| --- | --- |
| `DATABASE_PASSWORD` | Supabase > Project Settings > Database |
| `MFA_ENCRYPTION_KEY` | The same key as before, or existing authenticator set-ups stop working. For a new installation: `openssl rand -base64 32` |

**Sign-in (Supabase).** Under Authentication > URL Configuration, Site URL is the website and Redirect URLs contains `https://resonance2k27.vercel.app/**`. The mail server is under Authentication > Emails > SMTP. For codes by email, the "Magic link" template must contain `{{ .Token }}`.

**Codes by phone.** Text messages need a paid service such as Twilio. In Supabase, open Authentication > Sign In / Providers > Phone, turn it on and enter the service's details. The "Continue with phone" button then appears on the website by itself.

## Start it on your computer

You need [Node.js 24](https://nodejs.org) and [JDK 25](https://adoptium.net).

1. Copy `.env.example` to `.resonance/api.env` in your home folder. Keep the API part and fill in the two secrets.
2. Then run:

```bash
npm install
npm run setup
npm run dev
```

The website opens at http://localhost:3000. It uses the live database, so what you change is real.

## Deploy

A push to `main` deploys both parts. The API applies new database migrations when it starts. On Render's free plan it sleeps when nobody uses it, and the first request then takes about a minute.

If the website moves to another address, add the address in two places: `WEB_ORIGIN` in `render.yaml`, and Redirect URLs in Supabase.

## The first administrator

Join on the website, confirm your email address, and run this once. It refuses to make a second owner.

```bash
npm run founder -- you@example.com
```

Administration is at `/staff` and asks for a code from an authenticator app.

## Tests

GitHub runs these on every push to `main` and `sudarshan`:

```bash
cd services/api && ./gradlew test
cd apps/web && npm run typecheck && npm run lint && npm test && npm run build
```

Browser tests use a throwaway copy with an empty database and need Docker:

```bash
npm run test:stack
# in a second terminal
npm run demo && cd apps/web && npm run e2e
```

## Folders

| Folder | What it holds |
| --- | --- |
| `apps/web` | The website |
| `services/api` | The API and database migrations |
| `supabase` | Sign-in settings |
| `firebase` | Optional Firebase rules |
| `scripts` | Local start, test copy, first administrator |
| `docs` | API description and screenshots |
