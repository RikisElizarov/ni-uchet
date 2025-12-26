# Инструкция по запуску

## 1) Запуск backend
cd backend
(активация venv при необходимости)
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

## 2) Сборка frontend
cd frontend
npm install
npm run build

## 3) Открытие приложения
http://127.0.0.1:8000/app

## Частые ошибки
- Не обновился фронт: сделать npm run build + Ctrl+Shift+R
- 401 Unauthorized: пользователь не вошёл / токен не сохранён
- Ошибки БД после смены моделей: удалить uchet.db и зарегистрировать заново (для учебного проекта).
