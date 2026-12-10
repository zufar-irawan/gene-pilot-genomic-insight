import os

from dotenv import load_dotenv
from sqlalchemy import select

from app.database import SessionLocal
from app.models import User
from app.core.security import hash_password

# Muat variabel dari backend/.env saat dijalankan dari folder backend.
load_dotenv()


def seed_user():
    email = os.environ.get("DUMMY_USER_EMAIL")
    password = os.environ.get("DUMMY_USER_PASSWORD")

    if not email or not password:
        raise SystemExit(
            "Set DUMMY_USER_EMAIL dan DUMMY_USER_PASSWORD di .env "
            "atau sebagai environment variable."
        )

    db = SessionLocal()

    try:
        existing_user = db.scalar(
            select(User).where(User.email == email)
        )

        if existing_user:
            print(f"User {email} already exists.")
            return

        user = User(
            email=email,
            hashed_password=hash_password(password)
        )

        db.add(user)
        db.commit()

        print(f"User {email} created successfully")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_user()
