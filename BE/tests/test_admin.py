import pytest

from create_admin import create_admin
from models.user import User

PKG = {
    "title": "Rome", "destination": "Italy", "price": 250.0,
    "description": "Nice", "available_seats": 10, "duration": "5 days",
    "image_url": "http://img/rome.jpg", "start_date": "2026-05-01",
}

ADMIN_ONLY = [
    ("get", "/admin/stats"), ("get", "/admin/users"), ("get", "/admin/bookings"),
    ("get", "/admin/messages"), ("get", "/users"), ("get", "/users/1"),
    ("post", "/packages"), ("put", "/packages/1"), ("delete", "/packages/1"),
    ("patch", "/admin/bookings/1"), ("patch", "/admin/users/1"),
]


def call(client, method, url, headers=None):
    kwargs = {"headers": headers} if headers else {}
    if method in ("post", "put", "patch"):
        kwargs["json"] = PKG
    return getattr(client, method)(url, **kwargs)


@pytest.mark.parametrize("method,url", ADMIN_ONLY)
def test_admin_routes_reject_anonymous(client, method, url):
    assert call(client, method, url).status_code in (401, 403)


@pytest.mark.parametrize("method,url", ADMIN_ONLY)
def test_admin_routes_reject_regular_user(client, auth_headers, method, url):
    assert call(client, method, url, auth_headers).status_code == 403


def test_register_cannot_grant_admin(client):
    client.post("/register", json={"username": "x", "first_name": "x", "last_name": "x",
                                   "email": "x@x.com", "password": "pw", "is_admin": True})
    token = client.post("/login", json={"identifier": "x", "password": "pw"}).json()["access_token"]
    me = client.get("/me", headers={"Authorization": f"Bearer {token}"}).json()
    assert me["is_admin"] is False


def test_me_reports_admin(client, admin_headers):
    assert client.get("/me", headers=admin_headers).json()["is_admin"] is True


def test_create_admin_promotes_existing_and_rejects_email_clash(db_session):
    create_admin(db_session, "bob", "bob@x.com", "password1")
    promoted = create_admin(db_session, "bob", "ignored@x.com", "newpassword")
    assert promoted.is_admin and db_session.query(User).count() == 1
    with pytest.raises(ValueError):
        create_admin(db_session, "other", "bob@x.com", "password1")


def test_stats(client, admin_headers, auth_headers, make_package):
    pkg = make_package(price=100.0, available_seats=5)
    client.post("/bookings", json={"package_id": pkg.id, "number_of_people": 2}, headers=auth_headers)
    stats = client.get("/admin/stats", headers=admin_headers).json()
    assert stats["users"] == 2 and stats["packages"] == 1 and stats["bookings"] == 1
    assert stats["bookings_by_status"]["pending"] == 1
    assert stats["revenue"] == 200.0


def test_users_listing_hides_password(client, admin_headers, auth_headers):
    users = client.get("/admin/users", headers=admin_headers).json()
    assert {u["username"] for u in users} == {"root", "alice"}
    assert all("password" not in u for u in users)


def test_role_update_and_self_demotion_blocked(client, admin_headers, auth_headers):
    users = {u["username"]: u["id"] for u in client.get("/admin/users", headers=admin_headers).json()}
    assert client.patch(f"/admin/users/{users['alice']}", json={"is_admin": True},
                        headers=admin_headers).status_code == 200
    assert client.patch(f"/admin/users/{users['root']}", json={"is_admin": False},
                        headers=admin_headers).status_code == 400
    assert client.patch("/admin/users/999", json={"is_admin": True},
                        headers=admin_headers).status_code == 404


def test_booking_status_updates_adjust_seats(client, admin_headers, auth_headers, make_package):
    pkg = make_package(available_seats=5)
    bid = client.post("/bookings", json={"package_id": pkg.id, "number_of_people": 2},
                      headers=auth_headers).json()["id"]
    seats = lambda: client.get(f"/packages/{pkg.id}").json()["available_seats"]
    assert seats() == 3

    assert client.patch(f"/admin/bookings/{bid}", json={"status": "confirmed"},
                        headers=admin_headers).status_code == 200
    assert seats() == 3
    client.patch(f"/admin/bookings/{bid}", json={"status": "cancelled"}, headers=admin_headers)
    assert seats() == 5
    client.patch(f"/admin/bookings/{bid}", json={"status": "pending"}, headers=admin_headers)
    assert seats() == 3


def test_booking_reactivation_needs_seats(client, admin_headers, auth_headers, make_package, db_session):
    pkg = make_package(available_seats=2)
    bid = client.post("/bookings", json={"package_id": pkg.id, "number_of_people": 2},
                      headers=auth_headers).json()["id"]
    client.patch(f"/admin/bookings/{bid}", json={"status": "cancelled"}, headers=admin_headers)
    pkg.available_seats = 0
    db_session.commit()
    r = client.patch(f"/admin/bookings/{bid}", json={"status": "confirmed"}, headers=admin_headers)
    assert r.status_code == 400


def test_booking_update_validation(client, admin_headers):
    assert client.patch("/admin/bookings/999", json={"status": "confirmed"},
                        headers=admin_headers).status_code == 404
    assert client.patch("/admin/bookings/1", json={"status": "bogus"},
                        headers=admin_headers).status_code == 422


def test_admin_lists_all_bookings_and_messages(client, admin_headers, auth_headers, make_package):
    pkg = make_package(title="Trip A")
    client.post("/bookings", json={"package_id": pkg.id, "number_of_people": 1}, headers=auth_headers)
    client.post("/contact", json={"name": "Ann", "email": "ann@x.com", "message": "hi"})
    bookings = client.get("/admin/bookings", headers=admin_headers).json()
    assert bookings[0]["username"] == "alice" and bookings[0]["package_title"] == "Trip A"
    assert client.get("/admin/messages", headers=admin_headers).json()[0]["name"] == "Ann"


def test_package_can_be_set_sold_out(client, admin_headers, make_package):
    pkg = make_package()
    r = client.put(f"/packages/{pkg.id}", json={**PKG, "available_seats": 0}, headers=admin_headers)
    assert r.status_code == 200
