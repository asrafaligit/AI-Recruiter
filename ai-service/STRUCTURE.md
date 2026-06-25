# FastAPI AI Service Folder Structure

```
ai-service/
├── app/
│   ├── main.py
│   ├── config.py
│   ├── api/
│   │   └── v1/
│   │       └── router.py
│   └── services/
│       ├── gemini_service.py  # Gemini API client
│       └── resume_parser.py   # Parse, rank, summary
├── requirements.txt
└── .env.example
```

**Stack:** Python, FastAPI, Gemini API
