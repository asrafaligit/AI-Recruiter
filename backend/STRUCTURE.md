# Backend Folder Structure

```
backend/
├── src/
│   ├── server.js              # Entry point
│   ├── app.js                 # Express app
│   ├── config/
│   │   ├── index.js           # Environment config
│   │   └── database.js        # MongoDB connection + tenant context
│   ├── models/
│   │   └── index.js           # Mongoose schemas & models
│   ├── domain/
│   │   └── constants/
│   │       └── roles.js       # RBAC + OAuth scopes
│   ├── middleware/
│   │   ├── authenticate.js    # JWT validation
│   │   ├── authorize.js       # RBAC + scope checks
│   │   ├── rateLimiter.js
│   │   └── errorHandler.js
│   ├── modules/
│   │   ├── auth/
│   │   ├── oauth/
│   │   ├── candidate/
│   │   ├── job/
│   │   ├── assessment/
│   │   └── interview/
│   ├── services/
│   │   ├── jwt.service.js
│   │   └── audit.service.js
│   ├── routes/
│   │   └── index.js
│   ├── scripts/
│   │   └── seed.js
│   └── utils/
│       └── logger.js
├── keys/                      # RSA JWT keys (gitignored)
├── scripts/
│   └── generate-keys.js
├── package.json
└── .env.example
```
