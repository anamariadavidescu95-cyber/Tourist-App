import httpx
import pytest

import llm
import main


def test_build_messages_without_user():
    msgs = llm.build_messages([{"role": "user", "content": "hi"}], None)
    assert msgs[0]["role"] == "system"
    assert "NOT logged in" in msgs[0]["content"]
    assert msgs[1] == {"role": "user", "content": "hi"}


def test_build_messages_includes_bookings():
    b = {"id": 4, "package_title": "Rome Tour", "destination": "Rome",
         "start_date": "2026-01-01", "duration": "3 days",
         "number_of_people": 2, "status": "pending"}
    assert "Booking #4: Rome Tour" in llm.build_messages([], [b])[0]["content"]
    assert "no bookings" in llm.build_messages([], [])[0]["content"]


def test_chat_completion_not_configured(monkeypatch):
    monkeypatch.delenv("LLM_API_KEY", raising=False)
    with pytest.raises(llm.LLMNotConfigured):
        llm.chat_completion([])


def test_chat_completion_parses_response(monkeypatch):
    monkeypatch.setenv("LLM_API_KEY", "k")
    captured = {}

    def fake_post(url, headers, json, timeout):
        captured.update(url=url, headers=headers, json=json)
        return httpx.Response(
            200, json={"choices": [{"message": {"content": " hello "}}]},
            request=httpx.Request("POST", url),
        )

    monkeypatch.setattr(llm.httpx, "post", fake_post)
    assert llm.chat_completion([{"role": "user", "content": "x"}]) == "hello"
    assert captured["url"].endswith("/chat/completions")
    assert captured["headers"]["Authorization"] == "Bearer k"


def test_chat_completion_http_error(monkeypatch):
    monkeypatch.setenv("LLM_API_KEY", "k")

    def fake_post(url, **kwargs):
        return httpx.Response(500, request=httpx.Request("POST", url))

    monkeypatch.setattr(llm.httpx, "post", fake_post)
    with pytest.raises(llm.LLMError):
        llm.chat_completion([])


def test_chat_endpoint_anonymous_gets_no_bookings(client, monkeypatch):
    seen = {}

    def fake(messages):
        seen["system"] = messages[0]["content"]
        return "ok"

    monkeypatch.setattr(main.llm, "chat_completion", fake)
    r = client.post("/chat", json={"messages": [{"role": "user", "content": "hi"}]})
    assert r.json() == {"reply": "ok"}
    assert "NOT logged in" in seen["system"]


def test_chat_endpoint_passes_only_own_bookings(client, auth_headers, make_package, monkeypatch):
    pkg = make_package(title="Secret Trip")
    client.post("/bookings", json={"package_id": pkg.id, "number_of_people": 1},
                headers=auth_headers)
    client.post("/register", json={"username": "eve", "first_name": "E", "last_name": "E",
                                   "email": "eve@x.com", "password": "pw"})
    eve_token = client.post("/login", json={"identifier": "eve", "password": "pw"}).json()["access_token"]
    seen = []
    monkeypatch.setattr(main.llm, "chat_completion",
                        lambda m: seen.append(m[0]["content"]) or "ok")
    body = {"messages": [{"role": "user", "content": "my bookings?"}]}
    client.post("/chat", json=body, headers=auth_headers)
    client.post("/chat", json=body, headers={"Authorization": f"Bearer {eve_token}"})
    assert "Secret Trip" in seen[0]
    assert "Secret Trip" not in seen[1]


def test_chat_endpoint_errors(client, monkeypatch):
    body = {"messages": [{"role": "user", "content": "hi"}]}

    def not_configured(_):
        raise main.llm.LLMNotConfigured()

    def failing(_):
        raise main.llm.LLMError("boom")

    monkeypatch.setattr(main.llm, "chat_completion", not_configured)
    assert client.post("/chat", json=body).status_code == 503
    monkeypatch.setattr(main.llm, "chat_completion", failing)
    assert client.post("/chat", json=body).status_code == 502


def test_chat_endpoint_validates_input(client):
    assert client.post("/chat", json={"messages": []}).status_code == 422
    bad = {"messages": [{"role": "system", "content": "x"}]}
    assert client.post("/chat", json=bad).status_code == 422


def test_admin_chat_requires_admin(client, auth_headers):
    body = {"messages": [{"role": "user", "content": "hi"}]}
    assert client.post("/admin/chat", json=body).status_code in (401, 403)
    assert client.post("/admin/chat", json=body, headers=auth_headers).status_code == 403


def test_admin_chat_sends_backoffice_data(client, admin_headers, auth_headers, make_package, monkeypatch):
    pkg = make_package(title="Secret Trip")
    client.post("/bookings", json={"package_id": pkg.id, "number_of_people": 2}, headers=auth_headers)
    client.post("/contact", json={"name": "Ann", "email": "ann@x.com", "message": "Need help"})
    seen = {}
    monkeypatch.setattr(main.llm, "chat_completion", lambda m: seen.update(m=m) or "done")
    r = client.post("/admin/chat", headers=admin_headers,
                    json={"messages": [{"role": "user", "content": "summary?"}]})
    assert r.json() == {"reply": "done"}
    system = seen["m"][0]["content"]
    assert "Secret Trip" in system and "alice" in system and "Need help" in system
    assert "revenue" in system
    assert "$2" not in system and "password" not in system.lower().replace("untrusted", "")
    assert seen["m"][-1] == {"role": "user", "content": "summary?"}


def test_admin_chat_errors(client, admin_headers, monkeypatch):
    body = {"messages": [{"role": "user", "content": "hi"}]}

    def not_configured(_):
        raise main.llm.LLMNotConfigured()

    monkeypatch.setattr(main.llm, "chat_completion", not_configured)
    r = client.post("/admin/chat", json=body, headers=admin_headers)
    assert r.status_code == 200 and "offline" in r.json()["reply"]


def test_admin_chat_fallback_answers_who_booked(client, admin_headers, auth_headers, make_package, monkeypatch):
    pkg = make_package(title="Paris Escape")
    make_package(title="Rome Trip")
    client.post("/bookings", json={"package_id": pkg.id, "number_of_people": 2}, headers=auth_headers)

    def down(_m):
        raise main.llm.LLMError("boom")

    monkeypatch.setattr(main.llm, "chat_completion", down)

    def ask(text):
        r = client.post("/admin/chat", headers=admin_headers,
                        json={"messages": [{"role": "user", "content": text}]})
        assert r.status_code == 200
        return r.json()["reply"]

    assert "alice" in ask("who booked Paris Escape?")
    assert "Nobody has booked it yet" in ask("who booked rome trip")
    assert "Paris Escape" in ask("bookings of alice")
    assert "Pending bookings (1)" in ask("show pending")
    assert "Try:" in ask("hello")


def test_admin_context_truncates_long_lists():
    stats = {"users": 0, "packages": 0, "bookings": 0, "messages": 0, "revenue": 0,
             "bookings_by_status": {"pending": 0, "confirmed": 0, "cancelled": 0}}
    msgs = [{"name": "n", "email": "e", "message": "x" * 1000}] * 60
    ctx = llm.format_admin_context(stats, [], [], [], msgs)
    assert "(+10 more not shown)" in ctx
    assert "x" * 301 not in ctx


def test_admin_context_lists_who_booked_each_package():
    stats = {"users": 0, "packages": 0, "bookings": 2, "messages": 0, "revenue": 0,
             "bookings_by_status": {"pending": 1, "confirmed": 1, "cancelled": 0}}
    base = {"package_id": 1, "package_title": "Paris Escape", "destination": "Paris",
            "booking_date": "2026-01-01", "status": "confirmed"}
    bookings = [
        {**base, "id": 2, "username": "bob", "full_name": "Bob Ray", "email": "b@x.com",
         "number_of_people": 3},
        {**base, "id": 1, "username": "alice", "full_name": "Alice Doe", "email": "a@x.com",
         "number_of_people": 2},
    ]
    ctx = llm.format_admin_context(stats, [], [], bookings, [])
    section = ctx.split("## Who booked each package")[1].split("##")[0]
    assert "Paris Escape (Paris), 2 bookings" in section
    assert "alice - Alice Doe <a@x.com> x2" in section
    assert "bob - Bob Ray <b@x.com> x3" in section


def test_admin_fallback_handles_free_form_questions(client, admin_headers, auth_headers, make_package, monkeypatch):
    pkg = make_package(title="Paris Escape", destination="France")
    client.post("/bookings", json={"package_id": pkg.id, "number_of_people": 2}, headers=auth_headers)
    client.post("/contact", json={"name": "Ann", "email": "ann@x.com", "message": "Need help"})
    monkeypatch.setattr(main.llm, "chat_completion", lambda m: (_ for _ in ()).throw(main.llm.LLMError("x")))

    def ask(text):
        return client.post("/admin/chat", headers=admin_headers,
                           json={"messages": [{"role": "user", "content": text}]}).json()["reply"]

    assert "alice" in ask("Who booked Paris?")
    assert "alice" in ask("who booked for france")
    assert "alice" in ask("show me all bookings")
    assert "root" in ask("list the customers")
    assert "Paris Escape" in ask("which trips are available?")
    assert "Need help" in ask("any new messages?")
