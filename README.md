# Internship Management Platform

A comprehensive, production-ready internship management platform for educational institutes. Manages student groups, mentors, weekly progress reports, and administrative oversight.

## 🏗️ Architecture

```
internship-portal/
├── backend/          # Express + TypeScript + Prisma API server
├── frontend/         # Next.js 14 + TypeScript + Tailwind CSS
├── types/            # Shared TypeScript interfaces
├── docker-compose.yml
└── package.json      # Root scripts (concurrent dev)
```

**Three account types:**
- **Admin** — Full system management
- **Mentor** — Reviews assigned groups' weekly reports
- **Group** — Shared login for student teams, submits weekly reports

## 📋 Prerequisites

- **Node.js** 20+
- **PostgreSQL** 15+ (or use Docker)
- **npm** 9+

## 🚀 Quick Start

### 1. Clone & Install

```bash
git clone <repo-url> internship-portal
cd internship-portal
npm run install:all
```

### 2. Start PostgreSQL

```bash
docker compose up -d
```

### 3. Configure Environment

```bash
cp backend/.env.example backend/.env
# Edit backend/.env if needed (defaults work for local dev)
```

### 4. Run Database Migration & Seed

```bash
cd backend
npx prisma migrate dev --name init
npx prisma db seed
cd ..
```

### 5. Start Development Servers

```bash
npm run dev
```

This starts both servers concurrently:
- **Backend**: http://localhost:4000
- **Frontend**: http://localhost:3000

## 🔑 Default Credentials

| Role    | Identifier                  | Password    |
|---------|-----------------------------|-------------|
| Admin   | admin@institute.edu         | Admin@123   |
| Mentor  | priya.sharma@institute.edu  | Mentor@123  |
| Mentor  | rajesh.kumar@institute.edu  | Mentor@123  |
| Group   | group001                    | Group@123   |
| Group   | group002                    | Group@123   |
| Group   | group003                    | Group@123   |

> Mentors and groups will be prompted to change their password on first login.

## 🔧 Environment Variables

### Backend (`backend/.env`)

| Variable               | Description                          | Default                        |
|------------------------|--------------------------------------|--------------------------------|
| `PORT`                 | Server port                          | `4000`                         |
| `NODE_ENV`             | Environment                          | `development`                  |
| `DATABASE_URL`         | PostgreSQL connection string         | Local Docker instance          |
| `JWT_ACCESS_SECRET`    | JWT signing secret (access tokens)   | Dev default                    |
| `JWT_REFRESH_SECRET`   | JWT signing secret (refresh tokens)  | Dev default                    |
| `JWT_ACCESS_EXPIRES_IN`| Access token TTL                     | `15m`                          |
| `JWT_REFRESH_EXPIRES_IN`| Refresh token TTL                   | `7d`                           |
| `FRONTEND_URL`         | CORS allowed origin                  | `http://localhost:3000`        |
| `SMTP_HOST`            | Email server host                    | `smtp.gmail.com`               |
| `SMTP_PORT`            | Email server port                    | `587`                          |
| `SMTP_USER`            | SMTP username                        | -                              |
| `SMTP_PASS`            | SMTP password                        | -                              |
| `UPLOAD_DIR`           | File upload directory                | `./uploads`                    |
| `MAX_FILE_SIZE`        | Max upload size (bytes)              | `26214400` (25MB)              |

### Frontend (`frontend/.env.local`)

| Variable              | Description              | Default                        |
|-----------------------|--------------------------|--------------------------------|
| `NEXT_PUBLIC_API_URL` | Backend API base URL     | `http://localhost:4000/api`    |

## 📜 Available Scripts

| Script             | Description                              |
|--------------------|------------------------------------------|
| `npm run dev`      | Start both frontend & backend            |
| `npm run build`    | Build both for production                |
| `npm run lint`     | Lint both projects                       |
| `npm run format`   | Format all code with Prettier            |
| `npm run db:migrate` | Run Prisma migrations                  |
| `npm run db:seed`  | Seed database with sample data           |
| `npm run db:studio`| Open Prisma Studio                       |
| `npm run test`     | Run backend tests                        |

## 🚢 Deployment

### Frontend (Vercel)
1. Connect your GitHub repo to Vercel
2. Set root directory to `frontend`
3. Add `NEXT_PUBLIC_API_URL` environment variable

### Backend (Oracle Cloud / Hetzner / Railway)
1. Build: `cd backend && npm run build`
2. Start: `node dist/index.js`
3. Set all environment variables
4. Ensure PostgreSQL is accessible

### Database (Supabase / Self-hosted)
1. Create a PostgreSQL 15+ database
2. Run: `npx prisma migrate deploy`
3. Run: `npx prisma db seed`

## 📦 Tech Stack

**Frontend:** Next.js 16, TypeScript, Tailwind CSS, TanStack Query, React Hook Form + Zod, Lucide Icons, Sonner  
**Backend:** Express, TypeScript, Prisma ORM, PostgreSQL, JWT, bcrypt, Multer, Zod  
**DevTools:** ESLint, Prettier, Jest, Docker Compose
