from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    anthropic_api_key: str | None = None
    vision_model: str = "claude-sonnet-5-5"
    # Si pas de clé API, on utilise un classifieur mock déterministe (démo offline).
    cors_origins: str = "*"

    return_window_days: int = 60

    database_url: str = "postgresql+psycopg://pn:pn@localhost:5432/pn"


settings = Settings()
