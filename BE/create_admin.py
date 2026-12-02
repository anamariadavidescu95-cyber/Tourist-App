"""Create an admin account, or promote an existing user to admin.

Usage:
    python create_admin.py --username admin --email admin@example.com
The password is read from the ADMIN_PASSWORD env var or prompted for.
"""
import argparse
import getpass
import os
import sys

from database import SessionLocal, ensure_schema
from models.user import User
from security import hash_password


def create_admin(db, username, email, password, first_name="Admin", last_name="User"):
    user = db.query(User).filter(User.username == username).first()
    if user:
        user.is_admin = True
        user.password = hash_password(password)
    else:
        if db.query(User).filter(User.email == email).first():
            raise ValueError("Email already in use by another account")
        user = User(
            username=username, email=email, first_name=first_name,
            last_name=last_name, password=hash_password(password), is_admin=True,
        )
        db.add(user)
    db.commit()
    db.refresh(user)
    return user


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--username", required=True)
    parser.add_argument("--email", required=True)
    args = parser.parse_args()
    password = os.getenv("ADMIN_PASSWORD") or getpass.getpass("Admin password: ")
    if len(password) < 8:
        sys.exit("Password must be at least 8 characters")

    ensure_schema()
    db = SessionLocal()
    try:
        user = create_admin(db, args.username, args.email, password)
    except ValueError as exc:
        sys.exit(str(exc))
    finally:
        db.close()
    print(f"Admin account ready: {user.username} ({user.email})")


if __name__ == "__main__":
    main()
