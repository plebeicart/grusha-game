# grusha-game · инструкции Codex

Работаем только в /home/sasha/grusha-game. Цель — новая персональная браузерная RPG на RPGAtlas. Текущая игра — «Гриша и Маша: приключение на Неве», пять глав и открытое продолжение.

## Начало и границы работы

- Сначала прочитай этот файл, [состояние](docs/PROJECT_STATE.md) и нужные разделы [архитектуры](docs/ARCHITECTURE.md) и [руководства](docs/CONTENT_GUIDE.md). Проверяй затронутый код, не повторяй весь аудит.
- Не меняй оригинал и соседние каталоги. До подтверждения независимого Git и очистки состава поставки запрещены push, загрузка артефактов и публикация. Не переноси прежних героев и сюжет без прямого указания. Личные материалы, включая производную графику, не используй.
- Сначала назначь новой игре уникальный RPGATLAS_GAME_ID и отдели миграции. Не очищай чужие сохранения. Изменения делай локально и обратимо, без массовой генерации scripts/operation-*.py. Не исправляй заодно посторонние ошибки. Новые инструкции и карта компонентов находятся в docs/PROJECT_STATE.md.
- После каждого крупного этапа обновляй PROJECT_STATE, при изменениях архитектуры и форматов актуализируй связанные документы. Завершай механику целиком, без заглушек.

## Код и данные

- TypeScript, классические JS-фабрики, Canvas 2D, опциональный Three.js, DOM/CSS, Web Audio, localStorage, Vite. Вход игры demo.html → src/demo/main.ts. Корень сайта открывает редактор. Сохраняй порядок загрузки js/ и окно зависимостей RPGAtlasDeps.
- Используй готовые src/engine/ (сцены, команды, состояние), src/shared/ (модели), src/renderer/ и src/platform/. Новые правила истории держи в данных и адаптерах src/demo/. Не переписывай ядро без технической необходимости.
- Карты demo/project.json требуют уникальных id, слоёв width × height, корректных passOv, точек прибытия и выходов. Проверяй обе стороны перехода и доступность цели.
- NPC — локальный id события, координаты, pages. Последняя подходящая страница побеждает. Проверяй trigger, priority, through, условия и завершение auto. Фоновые маршруты связывай через demo/ambient.json.
- Квесты связывай nextQuestIds и autoStartNext, запускай первый один раз. Согласуй demo/objectives.json, команды событий, переключатели и выдачу наград. Возвращай Promise сцен из script.
- Для мини-игр используй playCatcher или отдельную модель и UI. Восстанавливай паузу, ввод, звук и обработчики при любом исходе. Продвигай сюжет только по успеху.
- Графику с проверенным происхождением регистрируй в demo/assets.json и project.assets.tiles. Не меняй занятые индексы. Тайлы 48×48, текущие листы персонажей 9×4, строки D/L/R/U. Сверяй пути с учётом регистра.
- Сохраняй симуляцию 60 Гц и интерполяцию. Не декодируй ресурсы в кадре. Проверяй F3, длинные сцены, повторные входы, мобильную вёрстку и управление.

## Проверки

Node и npm, CI использует Node 20. npm ci для чистой установки. npm run dev → /demo.html. npm run build → dist/, npm run preview для проверки сборки. После крупных изменений выполняй npm run typecheck, npm run lint, npm run test:unit, npm test, npm run test:e2e -- neva для новой истории. Для сети есть npm run test:net. Проверяй консоль, запросы, клавиатуру и касания, проигрыш и повтор, переходы, Save/Continue, финал. Отмечай непроверенное отдельно.

# RPGAtlas AI Contribution Memory

## Patch Notes Requirement

Every AI-assisted feature addition or substantial project change must include a short, descriptive
entry in `js/patch-notes.js`.

- Prepend the new entry to the top of the `PATCH_NOTES` array so the newest update appears first.
- Never overwrite, remove, reorder, or summarize away previous patch notes.
- Include the date, a concise title, a one-sentence summary, and a short list of notable user-facing
  additions or changes.
- Keep entries easily digestible. Name new commands, buttons, tools, or major behaviors explicitly.
- Small bug fixes, formatting-only edits, and internal maintenance do not require an entry unless
  they materially affect users.
