# SEO-модернизация (MVP)

## Что сделано
1. В `frontend/index.html` добавлены:
   - title
   - meta description
   - meta keywords
   - meta robots (index,follow)

2. Добавлены файлы:
   - `frontend/public/robots.txt`
   - `frontend/public/sitemap.xml`

3. Backend настроен так, чтобы эти файлы реально отдавались:
   - GET /robots.txt
   - GET /sitemap.xml
   - GET /app/robots.txt
   - GET /app/sitemap.xml

## Как проверить
1) Пересобрать фронт: `npm run build`
2) Открыть в браузере:
   - http://127.0.0.1:8000/robots.txt
   - http://127.0.0.1:8000/sitemap.xml
3) Открыть /app и убедиться, что title и description присутствуют в исходнике страницы.
