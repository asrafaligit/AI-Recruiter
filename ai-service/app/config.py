from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    app_name: str = "AI Recruiter AI Service"
    debug: bool = False
    port: int = 8000
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"

    class Config:
        env_file = ".env"

settings = Settings()
