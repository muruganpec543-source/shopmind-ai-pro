from fastapi import APIRouter

from app.api.v1 import admin, agents, auth, cart, orders, products, stores

api_router = APIRouter(prefix="/api/v1")
for module in (auth, stores, products, cart, orders, agents, admin):
    api_router.include_router(module.router)
