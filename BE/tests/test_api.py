from models.contact_message import ContactMessage
from models.package_image import PackageImage

PKG = {
    "title": "Rome", "destination": "Italy", "price": 250.0,
    "description": "Nice", "available_seats": 10, "duration": "5 days",
    "image_url": "http://img/rome.jpg", "start_date": "2026-05-01",
}


# ---- packages ----
def test_package_create_list_get(client, admin_headers):
    created = client.post("/packages", json=PKG, headers=admin_headers)
    assert created.status_code == 200
    pid = created.json()["id"]

    assert len(client.get("/packages").json()) == 1
    body = client.get(f"/packages/{pid}").json()
    assert body["title"] == "Rome"
    assert body["images"] == ["http://img/rome.jpg"]


def test_package_get_missing_404(client):
    assert client.get("/packages/999").status_code == 404


def test_package_images_dedup_and_order(client, db_session, make_package):
    pkg = make_package(image_url="http://a")
    db_session.add_all([
        PackageImage(package_id=pkg.id, url="http://c", position=2),
        PackageImage(package_id=pkg.id, url="http://b", position=1),
        PackageImage(package_id=pkg.id, url="http://a", position=0),
    ])
    db_session.commit()
    assert client.get(f"/packages/{pkg.id}").json()["images"] == [
        "http://a", "http://b", "http://c"
    ]


def test_package_update(client, make_package, admin_headers):
    pkg = make_package()
    resp = client.put(f"/packages/{pkg.id}", json=PKG, headers=admin_headers)
    assert resp.status_code == 200
    assert client.get(f"/packages/{pkg.id}").json()["title"] == "Rome"


def test_package_update_missing_404(client, admin_headers):
    assert client.put("/packages/999", json=PKG, headers=admin_headers).status_code == 404


def test_package_delete(client, make_package, admin_headers):
    pkg = make_package()
    assert client.delete(f"/packages/{pkg.id}", headers=admin_headers).status_code == 200
    assert client.get(f"/packages/{pkg.id}").status_code == 404


# ---- auth ----
def test_register_and_duplicates(client):
    user = {"username": "bob", "first_name": "B", "last_name": "B",
            "email": "bob@x.com", "password": "pw"}
    assert client.post("/register", json=user).status_code == 200
    dup_name = client.post("/register", json={**user, "email": "other@x.com"})
    assert dup_name.status_code == 400 and "Username" in dup_name.json()["detail"]
    dup_email = client.post("/register", json={**user, "username": "other"})
    assert dup_email.status_code == 400 and "Email" in dup_email.json()["detail"]


def test_login_by_username_and_email(client, auth_headers):
    for ident in ("alice", "alice@example.com"):
        r = client.post("/login", json={"identifier": ident, "password": "secret123"})
        assert r.status_code == 200
        assert r.json()["token_type"] == "bearer"


def test_login_invalid(client, auth_headers):
    assert client.post("/login", json={"identifier": "alice", "password": "bad"}).status_code == 401
    assert client.post("/login", json={"identifier": "ghost", "password": "x"}).status_code == 401


def test_me(client, auth_headers):
    r = client.get("/me", headers=auth_headers)
    assert r.status_code == 200
    assert r.json()["username"] == "alice"
    assert "password" not in r.json()


def test_protected_endpoints_reject_bad_token(client):
    assert client.get("/me").status_code in (401, 403)
    r = client.get("/me", headers={"Authorization": "Bearer junk"})
    assert r.status_code == 401


# ---- bookings ----
def test_create_booking_reduces_seats(client, auth_headers, make_package):
    pkg = make_package(available_seats=5)
    r = client.post("/bookings", json={"package_id": pkg.id, "number_of_people": 2},
                    headers=auth_headers)
    assert r.status_code == 201
    assert r.json()["status"] == "pending"
    assert client.get(f"/packages/{pkg.id}").json()["available_seats"] == 3


def test_booking_errors(client, auth_headers, make_package):
    pkg = make_package(available_seats=2)
    assert client.post("/bookings", json={"package_id": 999, "number_of_people": 1},
                       headers=auth_headers).status_code == 404
    assert client.post("/bookings", json={"package_id": pkg.id, "number_of_people": 3},
                       headers=auth_headers).status_code == 400
    assert client.post("/bookings", json={"package_id": pkg.id, "number_of_people": 0},
                       headers=auth_headers).status_code == 422
    assert client.post("/bookings", json={"package_id": pkg.id, "number_of_people": 1},
                       headers=auth_headers).status_code == 201
    assert client.post("/bookings", json={"package_id": pkg.id, "number_of_people": 1},
                       headers=auth_headers).status_code == 409


def test_list_and_get_bookings(client, auth_headers, make_package):
    pkg = make_package(title="Trip A")
    bid = client.post("/bookings", json={"package_id": pkg.id, "number_of_people": 1},
                      headers=auth_headers).json()["id"]
    listing = client.get("/bookings", headers=auth_headers).json()
    assert listing[0]["package_title"] == "Trip A"
    assert client.get(f"/bookings/{bid}", headers=auth_headers).status_code == 200
    assert client.get("/bookings/999", headers=auth_headers).status_code == 404


def test_booking_not_visible_to_other_user(client, auth_headers, make_package):
    pkg = make_package()
    bid = client.post("/bookings", json={"package_id": pkg.id, "number_of_people": 1},
                      headers=auth_headers).json()["id"]
    client.post("/register", json={"username": "eve", "first_name": "E", "last_name": "E",
                                   "email": "eve@x.com", "password": "pw"})
    token = client.post("/login", json={"identifier": "eve", "password": "pw"}).json()["access_token"]
    eve = {"Authorization": f"Bearer {token}"}
    assert client.get(f"/bookings/{bid}", headers=eve).status_code == 404
    assert client.get("/bookings", headers=eve).json() == []


# ---- favorites ----
def test_favorites_flow(client, auth_headers, make_package):
    pkg = make_package()
    assert client.post("/favorites", json={"package_id": pkg.id},
                       headers=auth_headers).json()["message"] == "Added to favorites"
    assert client.post("/favorites", json={"package_id": pkg.id},
                       headers=auth_headers).json()["message"] == "Already in favorites"
    favs = client.get("/favorites", headers=auth_headers).json()
    assert [f["id"] for f in favs] == [pkg.id]
    client.delete(f"/favorites/{pkg.id}", headers=auth_headers)
    assert client.get("/favorites", headers=auth_headers).json() == []


# ---- contact ----
def test_contact_saved_and_trimmed(client, db_session):
    r = client.post("/contact", json={"name": " Ann ", "email": "ann@x.com", "message": " hi "})
    assert r.status_code == 201
    msg = db_session.query(ContactMessage).one()
    assert (msg.name, msg.message) == ("Ann", "hi")


def test_contact_invalid(client):
    r = client.post("/contact", json={"name": "A", "email": "bad", "message": "m"})
    assert r.status_code == 422


# ---- popular destinations ----
def test_popular_destinations_ranking_and_limit(client, auth_headers, make_package):
    make_package(destination="Paris")
    rome = make_package(destination="Rome")
    client.post("/bookings", json={"package_id": rome.id, "number_of_people": 1},
                headers=auth_headers)
    ranked = client.get("/destinations/popular").json()
    assert [d["destination"] for d in ranked] == ["Rome", "Paris"]
    assert ranked[0]["bookings"] == 1
    assert len(client.get("/destinations/popular?limit=1").json()) == 1
