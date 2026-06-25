# Frontend Folder Structure

```
frontend/
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── api/
│   │   └── client.js          # Fetch wrapper with auth
│   ├── store/
│   │   ├── index.js           # Redux store
│   │   └── slices/
│   │       ├── authSlice.js
│   │       └── uiSlice.js
│   ├── routes/
│   │   └── ProtectedRoute.jsx
│   ├── layouts/
│   │   └── DashboardLayout.jsx
│   ├── pages/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── candidates/
│   │   └── jobs/
│   ├── theme/
│   │   └── index.js           # MUI theme
│   └── utils/
│       ├── pkce.js            # OAuth PKCE helpers
│       └── permissions.js
├── index.html
├── vite.config.js
└── package.json
```

**Stack:** React, JavaScript, Vite, Redux Toolkit, Material UI, React Router
