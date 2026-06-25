# MCP Server Folder Structure

```
mcp-server/
├── src/
│   ├── server.js              # HTTP entry (Streamable HTTP transport)
│   ├── config/
│   │   └── index.js
│   ├── auth/
│   │   ├── jwt.validator.js
│   │   └── permission.engine.js
│   ├── mcp/
│   │   ├── server.js          # MCP Server instance
│   │   └── tools/
│   │       └── index.js       # 11 recruitment tools
│   ├── clients/
│   │   └── api.client.js      # Backend API client
│   └── middleware/
│       └── audit.js
├── package.json
└── .env.example
```

**Stack:** JavaScript, Official MCP SDK, Streamable HTTP, OAuth tool authorization
