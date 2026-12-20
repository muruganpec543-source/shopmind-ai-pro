from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select, update

from app.api.v1.limits import auth_limiter
from app.core.config import settings
from app.core.deps import CurrentUser, DbSession
from app.core.errors import Conflict, Forbidden, Unauthorized
from app.core.security import (
    create_access_token, create_refresh_token, decode_token, hash_password, verify_password,
)
from app.models.user import RefreshToken, User
from app.schemas.auth import RegisterRequest, TokenOut, UserOut
from app.schemas.common import Message

router = APIRouter(prefix="/auth", tags=["Auth"])

COOKIE_NAME = "refresh_token"
COOKIE_PATH = "/api/v1/auth"


def _issue_tokens(db, user: User, response: Response) -> TokenOut:
    refresh, jti, exp = create_refresh_token(user.id)
    db.add(RefreshToken(jti=jti, user_id=user.id, expires_at=exp))
    db.commit()
    response.set_cookie(
        COOKIE_NAME, refresh, httponly=True, secure=settings.COOKIE_SECURE, samesite="lax",
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400, path=COOKIE_PATH,
    )
    return TokenOut(
        access_token=create_access_token(user.id),
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED,
             dependencies=[Depends(auth_limiter)])
def register(data: RegisterRequest, db: DbSession):
    email = data.email.lower()
    if db.scalars(select(User).where(User.email == email)).first():
        raise Conflict("Email already registered")
    user = User(name=data.name, email=email, hashed_password=hash_password(data.password), role="customer")
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=TokenOut, dependencies=[Depends(auth_limiter)])
def login(response: Response, db: DbSession, form: Annotated[OAuth2PasswordRequestForm, Depends()]):
    user = db.scalars(select(User).where(User.email == form.username.lower())).first()
    if not user or not verify_password(form.password, user.hashed_password) or not user.is_active:
        raise Unauthorized("Invalid email or password")
    return _issue_tokens(db, user, response)


@router.post("/demo", response_model=TokenOut, dependencies=[Depends(auth_limiter)])
def demo_login(response: Response, db: DbSession):
    if not settings.DEMO_LOGIN_ENABLED or not settings.SEED_DEMO_DATA:
        raise Forbidden("Demo login is not available")
    user = db.scalars(select(User).where(User.email == "demo@shopmind.ai")).first()
    if not user or not user.is_active:
        raise Unauthorized("Demo account is unavailable")
    return _issue_tokens(db, user, response)


@router.post("/refresh", response_model=TokenOut, dependencies=[Depends(auth_limiter)])
def refresh(response: Response, db: DbSession, refresh_token: Annotated[str | None, Cookie()] = None):
    if not refresh_token:
        raise Unauthorized("Not logged in")
    payload = decode_token(refresh_token, "refresh")
    record = db.scalars(select(RefreshToken).where(RefreshToken.jti == payload["jti"])).first()
    if not record:
        raise Unauthorized("Invalid session")
    if record.revoked:
        # A rotated token was replayed: assume theft and end every session of this user.
        db.execute(update(RefreshToken).where(RefreshToken.user_id == record.user_id).values(revoked=True))
        db.commit()
        raise Unauthorized("Session expired, please log in again")
    user = db.get(User, record.user_id)
    if not user or not user.is_active:
        raise Unauthorized("Account not found or disabled")
    record.revoked = True
    return _issue_tokens(db, user, response)


@router.post("/logout", response_model=Message)
def logout(response: Response, db: DbSession, refresh_token: Annotated[str | None, Cookie()] = None):
    if refresh_token:
        try:
            payload = decode_token(refresh_token, "refresh")
            db.execute(update(RefreshToken).where(RefreshToken.jti == payload["jti"]).values(revoked=True))
            db.commit()
        except Unauthorized:
            pass
    response.delete_cookie(COOKIE_NAME, path=COOKIE_PATH)
    return Message(message="Logged out")


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser):
    return user
