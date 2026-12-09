import os

from sqlalchemy import select
from app.database import SessionLocal
from app.models import User
from app.core.security import hash_password

def seed_user():
    email = os.environ["DUMMY_USER_EMAIL"]
    password = os.environ["DUMMY_USER_PASSOWORD"]

    db = SessionLocal()

    try:
        existing_user = db.scalar(
            select(User).where(User.email == email)
        )

        if existing_user:
            print(f"User {email} already exists.")
            return

        user = User(
            email = email,
            hashed_password = hash_password(password)
        )

        db.add(user)
        db.commit()

        print(f"User {email} created successfuly")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed_user()