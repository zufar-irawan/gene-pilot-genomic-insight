from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent

class Settings(BaseSettings):
    ENTREZ_EMAIL:str = "fakeemail@email.com"
    DEBUG: bool = False
    DATABASE_URL: str = (
        "postgresql+psycopg://postgres:root@localhost:5432/db_genepilot"
    )
    # Path executable eksternal. Kosongkan untuk mencari otomatis di PATH.
    MAFFT_PATH: str = ""
    IQTREE_PATH: str = ""
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 300

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()