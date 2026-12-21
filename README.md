# Гриша и Маша: приключение на Неве

Браузерная игра на RPGAtlas. Лицензия движка находится в LICENSE, лицензия шрифта в demo/fonts/OFL.txt.

## Проверка GitHub Pages

Используйте Node.js 22 и npm. В каталоге исходников выполните следующие команды.

```sh
npm ci
npm run build:pages
npm run preview:pages -- --port 4618 --strictPort
```

Откройте http://localhost:4618/grusha-game/ . В каталоге dist-pages создаётся index.html с игрой. Каталог сборки не включается в Git. Пути файлов чувствительны к регистру. При добавлении графики вне demo/assets.json и CSS обновляйте список ресурсов в vite.pages.config.mjs.

## Публикация

В настройках репозитория plebeicart/grusha-game выберите **Settings → Pages → Build and deployment → Source → GitHub Actions**. После отправки изменений в main workflow pages.yml собирает только игру и разворачивает dist-pages. Публичный адрес после успешного развёртывания — https://plebeicart.github.io/grusha-game/ .
