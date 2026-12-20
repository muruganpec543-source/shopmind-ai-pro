.PHONY: backend frontend test lint up migrate

backend:
	cd backend && uvicorn app.main:app --reload

frontend:
	cd frontend && npm run dev

test:
	cd backend && pytest -q

lint:
	cd backend && ruff check .

migrate:
	cd backend && alembic revision --autogenerate -m "$(m)" && alembic upgrade head

up:
	docker compose up --build
