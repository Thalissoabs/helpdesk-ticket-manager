# Helpdesk Ticket Manager

A small, production-shaped helpdesk application built to demonstrate full-stack skills:
**TypeScript · React · Node/Express · PostgreSQL (Prisma) · Docker Compose**.

It covers the workflow I know from 20 years of IT support: tickets, priorities, SLA deadlines,
assignment and an admin view — but rebuilt with a modern stack.

## Features (MVP)

- JWT authentication with roles (`ADMIN`, `AGENT`)
- Ticket CRUD: title, description, priority, status, assignee
- SLA deadlines calculated from priority (URGENT 4h · HIGH 8h · MEDIUM 24h · LOW 72h)
- Overdue detection and dashboard counters
- REST API documented below
- Unit tests for the SLA rules

## Architecture

```
web (React + Vite)  ──HTTP──>  api (Express + TypeScript)  ──Prisma──>  PostgreSQL
                                      │
                                      └── JWT auth middleware
```

```
helpdesk-ticket-manager/
├── api/                 Express API, Prisma schema, tests
├── web/                 React client
├── docker-compose.yml   PostgreSQL for local development
└── README.md
```

## Getting started

### 1. Database

```bash
docker compose up -d
```

### 2. API

```bash
cd api
cp .env.example .env        # set DATABASE_URL and JWT_SECRET
npm install
npx prisma migrate dev --name init
npm run seed                # creates the admin user from ADMIN_EMAIL/ADMIN_PASSWORD
npm run dev                 # http://localhost:3001
```

### 3. Web

```bash
cd web
npm install
npm run dev                 # http://localhost:5173
```

## API

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/auth/login` | — | Returns a JWT |
| GET | `/tickets` | JWT | List tickets (`?status=&priority=`) |
| POST | `/tickets` | JWT | Create a ticket (SLA deadline calculated) |
| GET | `/tickets/:id` | JWT | Ticket details |
| PATCH | `/tickets/:id` | JWT | Update status / assignee |
| GET | `/stats` | JWT | Counters by status and overdue |

## Technical decisions

- **Prisma** for typed schema + migrations, instead of hand-written SQL.
- **SLA computed on the server** at creation time, so the deadline cannot be tampered with by the client.
- **JWT in `Authorization: Bearer`** — stateless and simple for an MVP; a production version would add refresh tokens.
- **Zod** for request validation; errors return `400` with field details.
- **Vitest** for pure business rules (SLA).

## Roadmap

- [ ] Comments/activity log per ticket
- [ ] Email notifications on assignment
- [ ] Dockerfile for API and web
- [ ] End-to-end tests (Playwright)

## License

MIT
