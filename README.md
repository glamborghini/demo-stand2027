# Мобильный демостенд Альфа-Бизнес

Версия 0.4.3. ММБ и КСБ открывают общий экран со счетами. Для сборки нужен Node.js 22.13 или новее.

```bash
npm ci
npm run build
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Локальный адрес — [127.0.0.1:8765](http://127.0.0.1:8765/).

## Публикация на GitHub Pages

Рабочий репозиторий — [glamborghini/demo-stand2027](https://github.com/glamborghini/demo-stand2027). При обновлении `main` GitHub Actions собирает и публикует сайт командой `npm run build -- --pages`. В настройках Pages источником публикации служит GitHub Actions.

При открытии демостенда и возврате из истории браузер проверяет версию публикации. HTML, стили, модули, шрифты и изображения плеера загружаются из каталога текущего коммита.

[Открыть демостенд](https://glamborghini.github.io/demo-stand2027/) · [Проверить статус публикации](https://github.com/glamborghini/demo-stand2027/actions)
