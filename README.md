# ResolveAI

AI-assisted support operations with explainable ticket triage, grounded
playbooks, and a human decision at the center of every resolution.

[![Live demo](https://img.shields.io/badge/Live_demo-GitHub_Pages-287a3a?style=for-the-badge&logo=github)](https://zephyrd18.github.io/resolveai/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev/)
[![OpenAI](https://img.shields.io/badge/OpenAI-Responses_API-111111?logo=openai&logoColor=white)](https://developers.openai.com/api/docs)
[![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers_%2B_D1-f38020?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/)

**[Open the interactive demo →](https://zephyrd18.github.io/resolveai/)**

Created by [Issam Driwech](https://www.linkedin.com/in/issam-driwech/) ·
[GitHub](https://github.com/ZephyrD18)

## What ResolveAI does

ResolveAI turns an incoming support ticket into a structured triage result:
priority, category, customer sentiment, impact, confidence, a cited knowledge
article, and recommended next steps.

The application surrounds that analysis with the rest of the operational
workflow:

- Search, filter, sort, and inspect the incident queue
- Create a ticket and run deterministic or model-assisted analysis
- Review confidence, evidence, and a grounded playbook
- Accept or reject a recommendation before resolving an incident
- Explore knowledge, analytics, and three persistent visual themes
- Continue working when the model is unavailable

## Two ways to run it

|             | GitHub Pages demo                        | Full-stack application                           |
| ----------- | ---------------------------------------- | ------------------------------------------------ |
| Best for    | Portfolio review and product exploration | Local development and server deployment          |
| Runtime     | Static Vite/React build                  | Vinext on Cloudflare Workers                     |
| Analysis    | Deterministic browser classifier         | OpenAI Responses API with deterministic fallback |
| Persistence | Browser `localStorage`                   | Cloudflare D1                                    |
| Secrets     | None                                     | Optional server-side `OPENAI_API_KEY`            |

GitHub Pages is static hosting, so the public demo intentionally makes no
server or OpenAI requests. Its data stays in the visitor's browser. The full-stack code remains in the same repository for reviewing the API, structured-output, and database implementation.

## Quick tour

1. Open the [live demo](https://zephyrd18.github.io/resolveai/).
2. Select incidents in the queue and inspect the AI triage panel.
3. Search, filter by priority, and sort the queue.
4. Open the cited knowledge article.
5. Review a resolution, provide feedback, and resolve the incident.
6. Create a new ticket and watch it get classified.
7. Visit **Knowledge**, **Analytics**, and **Settings**.

Try this ticket to exercise the P1 identity-and-access path:

```text
Title: Production SSO outage blocking all employees
Customer: Meridian Health
Description: All users are stuck in a login loop after MFA. Production
access is blocked across Chrome and Edge, and the identity provider is healthy.
```

## Architecture

```mermaid
flowchart LR
    UI["React operations workspace"]

    subgraph Pages["GitHub Pages demo"]
        Rules["Deterministic triage"]
        Local["Browser localStorage"]
    end

    subgraph Full["Full-stack runtime"]
        API["Next-compatible route handlers"]
        Model["OpenAI Responses API"]
        Fallback["Deterministic fallback"]
        D1["Cloudflare D1"]
    end

    UI --> Rules
    Rules --> Local
    UI --> API
    API --> Model
    API --> Fallback
    API --> D1
```

The model is constrained to a strict JSON Schema. Application code owns input
validation, fallback behavior, persistence, status changes, feedback, and the
final human approval.

## Technology

- React 19 and TypeScript
- Next-compatible App Router through Vinext
- Vite 8
- Cloudflare Workers and D1
- Drizzle ORM
- OpenAI Responses API with Structured Outputs
- CSS custom properties with responsive, accessible layouts
- GitHub Actions and GitHub Pages

## Run locally

Requirements: Node.js 22.13 or newer and npm.

```bash
npm ci
```

Run the same browser-only demo published to GitHub Pages:

```bash
npm run dev:pages
```

Run the full-stack Worker application:

```bash
cp .env.example .env.local
npm run dev
```

The OpenAI key is optional. Without one, the server uses the deterministic
fallback. The full-stack helper scripts require Bash and are best run on Linux
or WSL.

### Environment

```env
OPENAI_API_KEY=your_server_side_key
OPENAI_MODEL=a_structured_output_capable_model
```

`DB` is a platform binding for Cloudflare D1, not a value placed in an
environment file. Never expose `OPENAI_API_KEY` in the GitHub Pages build.

## Commands

| Command                 | Purpose                                    |
| ----------------------- | ------------------------------------------ |
| `npm run dev:pages`     | Start the browser-demo development server  |
| `npm run build:pages`   | Build the static demo into `dist-pages/`   |
| `npm run preview:pages` | Preview the static production build        |
| `npm run dev`           | Start the Vinext/Worker development server |
| `npm run build`         | Build and validate the Worker artifact     |
| `npm test`              | Build and run the rendered HTML smoke test |
| `npm run lint`          | Run ESLint                                 |
| `npm run db:generate`   | Generate a Drizzle migration               |

## GitHub Pages deployment

The workflow at
`.github/workflows/deploy-pages.yml` builds and deploys the browser demo on
every push to `main`. It can also be run manually from the **Actions** tab.

For the first deployment:

1. Open the repository's **Settings → Pages**.
2. Set **Build and deployment → Source** to **GitHub Actions**.
3. Push these files to `main`, or run **Deploy GitHub Pages demo** manually.

The Vite base path is derived from `GITHUB_REPOSITORY`, so forks and renamed
repositories deploy under their own project path.

## Project map

```text
app/
├── api/                         # Analysis, ticket, and feedback routes
├── resolve-ai-app.tsx           # Shared interactive UI and demo behavior
└── globals.css                  # Design tokens, components, and layouts
db/                              # Drizzle schema and D1 queries
github-pages/                    # Static demo HTML and React entry point
lib/analysis.ts                  # Shared schema and deterministic classifier
worker/                          # Cloudflare Worker entry point
.github/workflows/
└── deploy-pages.yml             # Pages build and deployment
vite.config.ts                   # Full-stack Vinext/Worker build
vite.github.config.ts            # Static GitHub Pages build
```

## Reliability and safety

- API keys remain server-side and are never used by the Pages build.
- Model output is constrained with a strict schema.
- Input length, enums, confidence, and API payloads are validated.
- Knowledge source IDs are limited to known playbooks.
- SQL operations use parameter binding.
- Model failures return usable deterministic analysis.
- A human explicitly reviews feedback and resolves each ticket.

This is a portfolio application, not a production support system. Before using
real customer data, add tenant-aware authentication and authorization, rate
limits, audit history, PII controls, observability, retention policies, and a
labeled evaluation suite.

## Current scope

Ticket creation, filtering, triage, resolution, feedback, knowledge browsing,
responsive navigation, and themes are interactive. The public demo stores
ticket changes locally. Seed tickets, knowledge metrics, analytics, pagination,
and notification controls are illustrative portfolio data.

## License

No open-source license is currently included. Add one before redistributing the
project or accepting external contributions.
