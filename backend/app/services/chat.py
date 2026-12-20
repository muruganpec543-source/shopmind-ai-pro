from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.workflow import run_agents
from app.core.errors import NotFound
from app.models.chat import ChatMessage, Conversation
from app.models.store import Store
from app.models.user import User

HISTORY_LIMIT = 10


def get_conversation(db: Session, user: User, conversation_id: int) -> Conversation:
    conv = db.get(Conversation, conversation_id)
    if not conv or conv.user_id != user.id:
        raise NotFound("Conversation not found")
    return conv


def handle_chat(db: Session, user: User, message: str, conversation_id: int | None, store_id: int) -> dict:
    if conversation_id:
        conv = get_conversation(db, user, conversation_id)
    else:
        store = db.get(Store, store_id)
        if not store or not store.is_active:
            raise NotFound("Store not found")
        conv = Conversation(user_id=user.id, store_id=store.id, title=message.strip()[:60])
        db.add(conv)
        db.commit()
        db.refresh(conv)

    recent = db.scalars(
        select(ChatMessage).where(ChatMessage.conversation_id == conv.id)
        .order_by(ChatMessage.id.desc()).limit(HISTORY_LIMIT)
    ).all()
    history = [{"role": m.role, "content": m.content, "agent": m.agent} for m in reversed(recent)]

    result = run_agents(db=db, user=user, store_id=conv.store_id, message=message, history=history)

    db.add(ChatMessage(conversation_id=conv.id, role="user", content=message))
    db.add(ChatMessage(conversation_id=conv.id, role="assistant", agent=result["agent"], content=result["response"]))
    db.commit()
    return {"conversation_id": conv.id, "agent": result["agent"], "response": result["response"]}
