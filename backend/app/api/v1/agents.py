from fastapi import APIRouter, Depends, status
from sqlalchemy import delete, select

from app.api.v1.limits import chat_limiter
from app.core.deps import CurrentUser, DbSession
from app.models.chat import ChatMessage, Conversation
from app.schemas.chat import ChatMessageOut, ChatRequest, ChatResponse, ConversationOut
from app.services import chat as service

router = APIRouter(prefix="/agents", tags=["AI Agents"])


@router.post("/chat", response_model=ChatResponse, dependencies=[Depends(chat_limiter)])
def chat(data: ChatRequest, db: DbSession, user: CurrentUser):
    return service.handle_chat(db, user, data.message, data.conversation_id, data.store_id)


@router.get("/conversations", response_model=list[ConversationOut])
def conversations(db: DbSession, user: CurrentUser):
    return db.scalars(
        select(Conversation).where(Conversation.user_id == user.id).order_by(Conversation.id.desc()).limit(50)
    ).all()


@router.get("/conversations/{conversation_id}/messages", response_model=list[ChatMessageOut])
def messages(conversation_id: int, db: DbSession, user: CurrentUser):
    conv = service.get_conversation(db, user, conversation_id)
    return db.scalars(
        select(ChatMessage).where(ChatMessage.conversation_id == conv.id).order_by(ChatMessage.id)
    ).all()


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(conversation_id: int, db: DbSession, user: CurrentUser):
    conv = service.get_conversation(db, user, conversation_id)
    db.execute(delete(ChatMessage).where(ChatMessage.conversation_id == conv.id))
    db.delete(conv)
    db.commit()
