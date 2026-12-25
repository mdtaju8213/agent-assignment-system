# Smart Agent Assignment Management System

A full-stack web application built with **Next.js, TypeScript, Prisma ORM, and MySQL** to manage agents, work requests, automatic task assignment, manual assignment, and agent workloads.

## Project Overview

The Smart Agent Assignment Management System helps organizations distribute incoming work requests among available agents based on their skills, workload capacity, and request priority.

It provides a centralized dashboard to monitor requests, manage agents, track assignments, and identify requests that cannot be assigned.

## Features

### Dashboard
- Overview of total requests, assigned requests, unassigned requests, and agents.
- Assignment and workload monitoring.

### Agent Management
- Create, view, update, and deactivate agents.
- Manage agent skills and working capacity.
- Prevent duplicate agent email addresses.
- Prevent reducing capacity below the agent's assigned workload.
- Exclude inactive agents from new assignments.

### Request Management
- Create, view, update, and delete work requests.
- Validate request information.
- Manage request priority, required skills, and effort hours.
- Protect assigned requests from unauthorized modification or deletion.

### Automatic Assignment Engine
- Assign requests automatically based on business rules.
- Process HIGH priority before MEDIUM and LOW priority.
- Process older requests first when priorities are equal.
- Match agent skills without case sensitivity.
- Consider available agent capacity.
- Prefer the best-fit agent based on remaining capacity.
- Track reasons for unassigned requests.

### Manual Assignment
- Assign requests to selected agents.
- Validate agent availability, required skills, and workload capacity.
- Prevent duplicate assignments.

### Assignment History
- View assignment records.
- Monitor agent workloads and available capacity.
- Retry eligible unassigned requests.

### Responsive UI
- Dashboard navigation.
- Responsive layouts for desktop and mobile screens.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js (App Router) | Full-stack application |
| React.js | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling and responsive design |
| MySQL | Relational database |
| Prisma ORM | Database access and migrations |
| Zod | Input validation |
| Vitest | Automated testing |
| Supertest | API integration testing |

## Project Structure

```text
agent-assignment-system/
│
├── app/
│   ├── agents/
│   ├── assignments/
│   ├── requests/
│   ├── api/
│   │   ├── agents/
│   │   ├── assignments/
│   │   ├── dashboard/
│   │   └── requests/
│   ├── layout.tsx
│   └── page.tsx
│
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.ts
│
├── src/
│   ├── lib/
│   │   ├── assignment-engine.ts
│   │   ├── assignment-engine.test.ts
│   │   ├── prisma.ts
│   │   └── validations.ts
│   └── types/
│
├── prisma.config.ts
├── vitest.config.ts
├── package.json
└── README.md
```

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/mdtaju8213/agent-assignment-system.git
```

```bash
cd agent-assignment-system
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure MySQL Database

Make sure MySQL Server is running.

Create a database:

```sql
CREATE DATABASE agent_assignment_db;
```

### 4. Configure Environment Variables

Create a `.env` file in the project root directory.

Add your MySQL connection string:

```env
DATABASE_URL="mysql://USER:PASSWORD@localhost:3306/agent_assignment_db"
```

Replace `USER` and `PASSWORD` with your local MySQL credentials.

**Important:** Never commit your real `.env` file or database credentials to GitHub.

### 5. Generate Prisma Client

```bash
npx prisma generate
```

### 6. Run Database Migrations

```bash
npx prisma migrate deploy
```

### 7. Start Development Server

```bash
npm run dev
```

Open:

http://localhost:3000

## Testing

The project includes automated tests for assignment logic and API behavior.

To run the test suite, configure `DATABASE_URL` to point to a separate test database, not your production database.

Example in PowerShell:

```powershell
$env:DATABASE_URL="mysql://USER:PASSWORD@localhost:3306/agent_assignment_test_db"
```

Apply migrations to the test database:

```bash
npx prisma migrate deploy
```

Run tests:

```bash
npm run test:run
```

**Important:** Automated integration tests may create or modify test records. Always use a dedicated test database.

## Production Build

Create a production build:

```bash
npm run build
```

Start the production server:

```bash
npm run start
```

## Future Enhancements

- Authentication and role-based access control.
- Real-time assignment notifications.
- Advanced workload analytics.
- Assignment performance reports.
- Cloud deployment and monitoring.

## Author

**Smart Agent Assignment Management System**

GitHub Repository:  
https://github.com/mdtaju8213/agent-assignment-system

---

Built with Next.js, TypeScript, Prisma, and MySQL.
