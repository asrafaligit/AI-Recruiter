# AI Recruiter — Multi-Tenant Recruitment Operating System

Enterprise-grade recruitment platform with multi-tenant isolation, OAuth 2.1 authorization, MCP server integration, and Gemini-powered AI.

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React, JavaScript, Vite, Redux Toolkit, Material UI, React Router |
| Backend | Node.js, Express.js, JavaScript |
| Database | MongoDB, Mongoose |
| Auth | OAuth 2.1, JWT, PKCE, RBAC, Scope-based authorization |
| MCP | Official MCP SDK, Streamable HTTP, OAuth-protected tools |
| AI | Python, FastAPI, Gemini API |

## Key Features

- **Multi-Tenant Isolation & Security**: Robust multi-tenancy utilizing OAuth 2.1 protocol with PKCE, RBAC, and scope-based permissions to secure candidate profiles, jobs, and organizational data.
- **Gemini-Powered AI Workflows**: A Python/FastAPI microservice utilizing the Gemini API to parse resumes, compute candidate match scores, generate automated summaries, and draft offer letters.
- **Model Context Protocol (MCP) Integration**: A custom Node.js MCP server exposing 17 specialized tools (candidate searching, interview scheduling, member management, bulk deletion) protected by OAuth scopes.
- **Student Dashboard & Online Assessments**: Dedicated portal allowing candidates/students to register, apply for jobs, and take timed MCQ assessments with automated grading and instant matching score sync.
- **Direct Team Provisioning**: Admin tools to directly register and manage organization members with granular role scopes (OrganizationAdmin, Recruiter, HiringManager, Interviewer).

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│   React     │────▶│  Express API │────▶│   MongoDB    │
│   Frontend  │     │  (Node.js)   │     │  (Mongoose)  │
└─────────────┘     └──────┬───────┘     └──────────────┘
                           │
         ┌─────────────────┼─────────────────┐
         ▼                 ▼                 ▼
┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│ MCP Server  │   │  FastAPI    │   │  Audit Logs │
│ (OAuth)     │   │  + Gemini   │   │  (MongoDB)  │
└─────────────┘   └─────────────┘   └─────────────┘
```

## Prerequisites

- Node.js 22+
- MongoDB 7+ (running locally or remote)
- Python 3.12+ (for AI service)
- Gemini API key

## Quick Start

### 1. MongoDB

Start MongoDB locally (default: `mongodb://localhost:27017`).

### 2. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run keys:generate
npm run seed
npm run dev
```

API: http://localhost:4000

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

App: http://localhost:5173

### 4. MCP Server

```bash
cd mcp-server
cp .env.example .env
npm install
npm run dev
```

MCP: http://localhost:4001/mcp

### 5. AI Service

```bash
cd ai-service
cp .env.example .env
# Set GEMINI_API_KEY in .env
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

AI docs: http://localhost:8000/docs

## Demo Credentials

After running `npm run seed` in backend:

- Email: `admin@demo.com`
- Password: `Admin123!`

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [API Reference](docs/API.md)
- [OAuth & RBAC](docs/OAUTH_RBAC.md)
- [MCP Tools](docs/MCP_TOOLS.md)
- [Middleware](docs/MIDDLEWARE.md)

## Project Structure

```
AI-Recruiter/
├── frontend/       React + Vite + Redux + MUI
├── backend/        Express + Mongoose + OAuth
├── mcp-server/     MCP SDK + tool authorization
├── ai-service/     FastAPI + Gemini
└── docs/           Architecture & design docs
```
