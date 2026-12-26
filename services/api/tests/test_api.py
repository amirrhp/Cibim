import uuid
from datetime import datetime, timedelta, timezone
from tests.conftest import register

def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}

def test_auth_flow_and_defaults(client):
    headers, tokens = register(client)
    assert client.get("/auth/me", headers=headers).json()["email"] == "emir@example.com"
    cats = client.get("/categories", headers=headers).json()
    assert len(cats) == 12 and any(c["name"] == "حقوق" for c in cats)
    # duplicate + wrong password + refresh
    assert client.post("/auth/register", json={"email": "emir@example.com", "password": "x-password", "name": "E"}).status_code == 409
    assert client.post("/auth/login", json={"email": "emir@example.com", "password": "wrong-pass"}).status_code == 401
    r = client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert r.status_code == 200 and r.json()["access_token"]
    # access token cannot be used as refresh
    assert client.post("/auth/refresh", json={"refresh_token": tokens["access_token"]}).status_code == 401
    assert client.get("/auth/me").status_code == 401

def test_no_family_no_family_view(client):
    headers, _ = register(client)
    assert client.get("/families/me", headers=headers).status_code == 404
    assert client.get("/families/me/transactions", headers=headers).status_code == 404
    assert client.get("/families/me/members", headers=headers).status_code == 404
    # cannot create a family transaction without a family
    assert client.post("/transactions", headers=headers,
                       json={"kind": "expense", "amount": 1000, "family": True}).status_code == 404

def test_family_isolation(client):
    emir, _ = register(client)
    niloofar, _ = register(client, "niloofar@example.com", "Niloofar")
    outsider, _ = register(client, "outsider@example.com", "Outsider")
    fam = client.post("/families", headers=emir, json={"name": "خانواده ما"}).json()
    assert client.post("/families/join", headers=niloofar,
                       json={"invite_code": fam["invite_code"]}).status_code == 200
    assert client.post("/families/join", headers=outsider,
                       json={"invite_code": "WRONG123"}).status_code == 404
    # family transaction visible to both members, invisible to outsider
    tx = client.post("/transactions", headers=emir,
                     json={"kind": "expense", "amount": 500000, "family": True, "note": "خرید خانه"}).json()
    assert [t["id"] for t in client.get("/families/me/transactions", headers=niloofar).json()] == [tx["id"]]
    assert client.get("/families/me", headers=outsider).status_code == 404
    assert client.get("/transactions", headers=outsider).json() == []
    pulled = client.get("/sync/pull", headers=outsider).json()
    assert all(t["id"] != tx["id"] for t in pulled["transactions"])
    # personal transaction stays personal
    client.post("/transactions", headers=emir, json={"kind": "income", "amount": 9000000})
    assert len(client.get("/transactions", headers=niloofar).json()) == 0
    members = client.get("/families/me/members", headers=emir).json()
    assert {m["name"] for m in members} == {"Emir", "Niloofar"}

def test_transaction_crud(client):
    headers, _ = register(client)
    tx = client.post("/transactions", headers=headers,
                     json={"kind": "expense", "amount": 250000, "note": "قهوه"}).json()
    assert tx["amount"] == 250000
    patched = client.patch(f"/transactions/{tx['id']}", headers=headers, json={"amount": 300000}).json()
    assert patched["amount"] == 300000
    assert client.delete(f"/transactions/{tx['id']}", headers=headers).status_code == 204
    assert client.get("/transactions", headers=headers).json() == []
    # tombstone still syncs
    pulled = client.get("/sync/pull", headers=headers).json()
    tomb = [t for t in pulled["transactions"] if t["id"] == tx["id"]]
    assert tomb and tomb[0]["deleted_at"] is not None
    assert client.post("/transactions", headers=headers,
                       json={"kind": "expense", "amount": 0}).status_code == 422

def test_sync_push_pull_and_conflict(client):
    headers, _ = register(client)
    tx_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    payload = {"transactions": [{"id": tx_id, "kind": "expense", "amount": 100000,
               "occurred_at": now.isoformat(), "updated_at": now.isoformat()}]}
    r = client.post("/sync/push", headers=headers, json=payload).json()
    assert r["applied"]["transactions"] == 1
    # older update loses (last-write-wins)
    older = {"transactions": [{"id": tx_id, "kind": "expense", "amount": 1,
             "occurred_at": now.isoformat(),
             "updated_at": (now - timedelta(hours=1)).isoformat()}]}
    assert client.post("/sync/push", headers=headers, json=older).json()["applied"]["transactions"] == 0
    # newer update wins, including delete tombstone
    newer = {"transactions": [{"id": tx_id, "kind": "expense", "amount": 120000,
             "occurred_at": now.isoformat(),
             "updated_at": (now + timedelta(hours=1)).isoformat(),
             "deleted_at": (now + timedelta(hours=1)).isoformat()}]}
    assert client.post("/sync/push", headers=headers, json=newer).json()["applied"]["transactions"] == 1
    pulled = client.get("/sync/pull", headers=headers).json()
    row = [t for t in pulled["transactions"] if t["id"] == tx_id][0]
    assert row["amount"] == 120000 and row["deleted_at"] is not None
    # another user cannot overwrite my row via sync
    other, _ = register(client, "other@example.com", "Other")
    attack = {"transactions": [{"id": tx_id, "kind": "income", "amount": 999,
              "occurred_at": now.isoformat(),
              "updated_at": (now + timedelta(days=1)).isoformat()}]}
    assert client.post("/sync/push", headers=other, json=attack).json()["applied"]["transactions"] == 0

def test_scope_alias_for_family_transaction(client):
    emir, _ = register(client)
    niloofar, _ = register(client, "niloofar@example.com", "Niloofar")
    fam = client.post("/families", headers=emir, json={"name": "F"}).json()
    client.post("/families/join", headers=niloofar, json={"invite_code": fam["invite_code"]})
    r = client.post("/transactions", headers=emir,
                    json={"kind": "expense", "amount": 5000, "scope": "family"})
    assert r.status_code == 201 and r.json()["family_id"] == fam["id"]
    assert any(t["amount"] == 5000 for t in client.get("/families/me/transactions", headers=niloofar).json())
