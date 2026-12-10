
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "MorphiX Backend"
    app_version: str = "1.0.0"
    max_upload_size_mb: int = 10
    storage_dir: str = "storage"

    secret_key: str = "development-only-change-this-secret"
    access_token_expire_minutes: int = 60

    database_url: str | None = None

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
