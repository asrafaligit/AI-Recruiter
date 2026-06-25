# Deployment Guide

## Local Development

Run each service independently:

| Service | Command | Port |
|---------|---------|------|
| MongoDB | `mongod` | 27017 |
| Backend | `cd backend && npm run dev` | 4000 |
| Frontend | `cd frontend && npm run dev` | 5173 |
| MCP Server | `cd mcp-server && npm run dev` | 4001 |
| AI Service | `cd ai-service && uvicorn app.main:app --reload` | 8000 |

## Environment Variables

### Backend (`backend/.env`)

```
MONGODB_URI=mongodb://localhost:27017/airecruiter
API_BASE_URL=http://localhost:4000
JWT_ISSUER=http://localhost:4000
JWT_AUDIENCE=airecruiter-api
AI_SERVICE_URL=http://localhost:8000
CORS_ORIGINS=http://localhost:5173
```

### AI Service (`ai-service/.env`)

```
GEMINI_API_KEY=your-api-key
GEMINI_MODEL=gemini-2.0-flash
```

### MCP Server (`mcp-server/.env`)

```
API_BASE_URL=http://localhost:4000
JWT_PUBLIC_KEY_PATH=../backend/keys/public.pem
JWT_ISSUER=http://localhost:4000
JWT_AUDIENCE=mcp-server
```

## Production Checklist

1. Generate production RSA keys: `npm run keys:generate`
2. Set `NODE_ENV=production` on backend and MCP server
3. Use a managed MongoDB instance (MongoDB Atlas or self-hosted replica set)
4. Configure HTTPS via reverse proxy (optional, not included in this project)
5. Set strong `GEMINI_API_KEY` and rotate periodically
6. Enable MongoDB authentication and network restrictions
7. Set secure CORS origins (no wildcards in production)

## Database

MongoDB collections are created automatically by Mongoose on first write. Run the seed script for demo data:

```bash
cd backend && npm run seed
```

## Health Checks

- Backend: `GET /api/v1/health` and `GET /api/v1/health/ready`
- MCP: `GET /health`
- AI: `GET /health`
