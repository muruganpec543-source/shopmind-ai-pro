from app.agents import llm
from tests.conftest import auth_headers, make_user


def fake_generate(contents, system_instruction=None, tools=None, temperature=0.3, retries=3):
    if system_instruction and system_instruction.startswith("ROUTER"):
        return "support"
    # prove the tools are bound to the right store and return real data
    policies = next(t for t in tools if t.__name__ == "get_store_policies")()
    return f"POLICY: {policies['policies']}"


def test_chat_persists_conversation_and_uses_tools(client, db, shop, monkeypatch):
    monkeypatch.setattr(llm, "generate", fake_generate)
    make_user(db, "c@example.com")
    h = auth_headers(client, "c@example.com")

    r = client.post("/api/v1/agents/chat", json={"message": "What is your return policy?", "store_id": shop["s1"].id}, headers=h)
    assert r.status_code == 200
    body = r.json()
    assert body["agent"] == "support" and "30 days" in body["response"]

    msgs = client.get(f"/api/v1/agents/conversations/{body['conversation_id']}/messages", headers=h).json()
    assert [m["role"] for m in msgs] == ["user", "assistant"]


def test_conversations_are_private(client, db, shop, monkeypatch):
    monkeypatch.setattr(llm, "generate", fake_generate)
    make_user(db, "c@example.com")
    make_user(db, "d@example.com")
    h, other = auth_headers(client, "c@example.com"), auth_headers(client, "d@example.com")
    cid = client.post("/api/v1/agents/chat", json={"message": "hi", "store_id": shop["s1"].id}, headers=h).json()["conversation_id"]
    assert client.get(f"/api/v1/agents/conversations/{cid}/messages", headers=other).status_code == 404
