from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent

class Settings(BaseSettings):
    # Konfigurasi awal
    ENTREZ_EMAIL:str = "fakeemail@email.com"
    DEBUG: bool = False

    # Database
    DATABASE_URL: str = (
        "postgresql+psycopg://postgres:root@localhost:5432/db_genepilot"
    )

    # Algoritma Biopython
    MAFFT_PATH: str = ""
    IQTREE_PATH: str = ""

    # Security
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 300

    # Frontend (CORS). Pisahkan beberapa origin dengan koma.
    FRONTEND_ORIGINS: str = "http://localhost:3000"

    # R2
    R2_ACCOUNT_ID: str
    R2_ACCESS_KEY_ID: str
    R2_SECRET_ACCESS_KEY: str
    R2_BUCKET_NAME: str
    R2_ENDPOINT_URL: str

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()