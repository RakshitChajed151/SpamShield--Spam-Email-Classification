from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent


class Settings(BaseSettings):
    app_name: str = "SpamShield"
    app_env: str = "development"
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    dataset_path: str = str(BASE_DIR / "data" / "SMSSpamCollection")
    dataset_url: str = "https://archive.ics.uci.edu/ml/machine-learning-databases/00228/smsspamcollection.zip"

    saved_models_dir: str = str(BASE_DIR / "saved_models")
    reports_dir: str = str(BASE_DIR / "reports")
    data_dir: str = str(BASE_DIR / "data")

    test_size: float = 0.2
    random_state: int = 42

    model_config = SettingsConfigDict(
        env_file=str(ROOT_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()

# Ensure runtime directories exist
Path(settings.data_dir).mkdir(parents=True, exist_ok=True)
Path(settings.saved_models_dir).mkdir(parents=True, exist_ok=True)
Path(settings.reports_dir).mkdir(parents=True, exist_ok=True)
