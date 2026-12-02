from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

SQLALCHEMY_DATABASE_URL = "sqlite:///./travel.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, 
    connect_args={"check_same_thread": False})

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def ensure_schema(bind=engine):
    """Create missing tables and add columns introduced after the DB was first created."""
    from sqlalchemy import inspect, text

    Base.metadata.create_all(bind=bind)
    columns = {c["name"] for c in inspect(bind).get_columns("users")}
    if "is_admin" not in columns:
        with bind.begin() as conn:
            conn.execute(text("ALTER TABLE users ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT 0"))
