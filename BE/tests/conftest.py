import os
import sys

os.environ.setdefault("SECRET_KEY", "test-secret")
os.environ.setdefault("ALGORITHM", "HS256")
os.environ.setdefault("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base
import main
from models.package import Package


@pytest.fixture
def db_session():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    Session = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = Session()
    yield session
    session.close()
    engine.dispose()


@pytest.fixture
def client(db_session):
    def override_get_db():
        yield db_session

    main.app.dependency_overrides[main.get_db] = override_get_db
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()


@pytest.fixture
def make_package(db_session):
    def _make(**kwargs):
        data = dict(
            title="Trip", destination="Paris", price=100.0, description="d",
            available_seats=5, duration="3 days", image_url="http://img/1.jpg",
            start_date="2026-01-01",
        )
        data.update(kwargs)
        pkg = Package(**data)
        db_session.add(pkg)
        db_session.commit()
        db_session.refresh(pkg)
        return pkg
    return _make


@pytest.fixture
def auth_headers(client):
    client.post("/register", json={
        "username": "alice", "first_name": "A", "last_name": "L",
        "email": "alice@example.com", "password": "secret123",
    })
    token = client.post(
        "/login", json={"identifier": "alice", "password": "secret123"}
    ).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def admin_headers(client, db_session):
    from create_admin import create_admin
    create_admin(db_session, "root", "root@example.com", "adminpass1")
    token = client.post(
        "/login", json={"identifier": "root", "password": "adminpass1"}
    ).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
