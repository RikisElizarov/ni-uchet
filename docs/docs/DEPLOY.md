# Размещение (MVP)

## Локальный запуск (один порт 8000)
Backend отдаёт SPA фронта по /app.

### Backend
1) cd backend
2) python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

### Frontend
1) cd frontend
2) npm install
3) npm run build

Открыть: http://127.0.0.1:8000/app

## Доступ из локальной сети (если нужно для демонстрации)
Запуск backend:
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

Дальше открыть на другом ПК:
http://IP_ТВОЕГО_ПК:8000/app
