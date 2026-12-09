# Мобильный демостенд Альфа-Бизнес

Версия 0.4.3. ММБ и КСБ открывают общий экран со счетами. Для сборки нужен Node.js 22.13 или новее.

```bash
npm ci
npm run build
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Локальный адрес — [127.0.0.1:8765](http://127.0.0.1:8765/).

## Публикация на GitHub Pages

Рабочий репозиторий — [glamborghini/demo-stand2027](https://github.com/glamborghini/demo-stand2027). После каждого обновления ветки `main` GitHub Pages автоматически публикует сайт из корня репозитория.

[Открыть демостенд](https://glamborghini.github.io/demo-stand2027/) · [Проверить статус публикации](https://github.com/glamborghini/demo-stand2027/actions)
