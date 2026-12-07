# Демо-стенд 2027

Плеер демо-стенда со сценарием VoC «Оставить отзыв». Для сборки нужен Node.js 22.13 или новее.

```bash
npm ci
npm run build
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Локальный адрес — [127.0.0.1:8765](http://127.0.0.1:8765/).

## Timeweb Cloud

1. В App Platform создайте фронтенд-приложение из этого репозитория и выберите ветку `main`.
2. Выберите «Другой JS-фреймворк» и среду Node.js 22.13 или новее. Для сборки укажите `npm run build`, для публикации — каталог `dist`.
3. Запустите деплой и откройте технический домен приложения.

[Инструкция Timeweb Cloud](https://timeweb.cloud/docs/apps/deploying-frontend-apps)
