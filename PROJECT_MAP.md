# Snowy Love · карта проекта

Срез рабочего дерева на 26.12.2026, включая локальные изменения. Пути от `/home/sasha/grusha-game`. Номера строк относятся к этому срезу. Для поиска после правок надёжнее использовать имена функций и ID.

**Быстрый маршрут по катерам** — постановка в `src/demo/voyage.ts` (`fleet` → `board` → `cruise` → `stop` → `resume`), игровой причал в `src/demo/world.ts`, кликабельные пассажиры в `src/demo/deck.ts`. Порядок запуска задаёт `demo/project.json`. Между этими функциями игрок перемещается по картам, разговаривает и проходит мини-игры.

## Каталоги и запуск

| Путь | Роль |
|---|---|
| `demo.html`, `css/play.css`, `css/demo.css`, `css/snowy.css` | Игровая страница, базовый интерфейс, HUD и сцены Невы, меню коллекции и кухня |
| `index.html`, `src/editor/`, `play.html` | Редактор в корне сайта и отдельная страница проигрывателя RPGAtlas |
| `src/demo/`, `demo/` | Адаптеры игр меню, данные Невы, изображения и шрифт |
| `js/`, `js/runtime/`, `src/shared/deps.ts` | Классические JS-фабрики и мост через `window.RPGAtlasDeps`. Порядок скриптов задан в `demo.html:26–37` |
| `src/engine/`, `src/shared/`, `src/renderer/`, `src/platform/` | Исполнение сцен и команд, модели симуляции, рендер, браузерное хранилище |
| `assets/`, `img/`, `server/`, `src-tauri/`, `bin/` | Общие ресурсы RPGAtlas, серверная и настольная части. Сюжетные изображения собраны отдельно в `demo/art/` |
| `package.json`, `tsconfig.json`, `vite.config.mjs`, `vite/` | npm-скрипты, TypeScript, сборка Vite в `dist/`. Локально `npm run dev` и `/demo.html` |
| `vite.pages.config.mjs`, `scripts/prepare-pages.mjs` | Сборка для Pages с игровым входом `dist-pages/index.html` и подготовка отдельной копии |
| `scripts/`, `tools/`, `docs/`, `docs-site/`, `wiki/` | Утилиты и документация. История изменений в `docs/PROJECT_STATE.md`, устройство в `docs/ARCHITECTURE.md`, форматы в `docs/CONTENT_GUIDE.md` |
| `tests/`, `tests-unit/`, `tests-e2e/`, `qa/`, `test-results/` | Проверки и результаты. Сценарии историй в `tests-e2e/neva.spec.mjs` и `tests-e2e/snowy.spec.mjs` |

Стек игры — TypeScript и JavaScript, Canvas 2D, DOM/CSS, Web Audio, localStorage. Движок поддерживает Three.js. Основные сцены этих историй используют 2D.

1. `src/demo/main.ts:54 start()` вызывает `installCollection()`, читает `demo/project.json`, `demo/assets.json`, `demo/objectives.json`, `demo/ambient.json`, ждёт `loadArt()`. Устанавливает `RPGATLAS_PROJECT`, `RPGATLAS_ASSETS`, `NevaObjectives` и `window.Neva`.
2. Динамический импорт `src/engine/main.ts` запускает `src/engine/boot.ts`. Затем адаптер подключает `attachTouchControls()`, `attachQuestGuide()` из `src/engine/quest-guide.ts`, `attachAmbientWorld()` из `src/demo/ambient-world.ts` (маршруты NPC), `attachNeva()` и `attachDeck()`.
3. `src/shared/sim/world.ts createWorld()` создаёт мир. В `src/engine/state/` находятся `default-world.ts`, состояние прохождения `game-state.ts` (G) и состояние интерфейса `engine-context.ts` (ctx). В `src/engine/loop.ts` функции `startLoop()` и `loop()` ведут симуляцию с шагом 1/60 с. `src/engine/render-glue.ts render()` интерполирует позиции между тактами.

## Меню и идентификаторы

В `src/demo/snowy.ts → installCollection()` задаются `RPGATLAS_GAME_ID` Невы и `RPGATLAS_TITLE` для `src/engine/scenes/title.ts`. После общего входа главное меню показывает четыре карточки.

| ID экрана | Обработчик |
|---|---|
| `passcode` | `lock()`, `digits()`, `enter()` — общий вход |
| `home` | `home()` — четыре карточки, индивидуальные кнопки продолжения и последнее сохранение через `mostRecent()` |
| `settings` | `settings()`, `fullscreen()` — звук, анимация, полный экран |
| `loading` | `play()` ожидает движок и разрешает Promise номером слота или null |
| `kitchen` | `bake()` запускает `gingerbread-house-v1` внутри меню |
| `secretPage` | `openGifts() → giftRoom()` — самостоятельная комната с пятью воспоминаниями |
| `postcard` | `openPostcard()` — Поляна первого снега, доступная по кнопке после 3/3 |

В `collection.ts` сохранены каталожные записи Невы и кухни. Две ячейки читают `snowy-love-v1:story:neva-grisha-masha-v1` и `snowy-love-v1:story:gingerbread-house-v1`. Для Невы учитывается весь набор целей 1, 3, 4, 5, 6 из одного прохождения или слота. Для кухни засчитывается любая концовка. Третья ячейка вычисляется из пяти прежних ключей `snowy-love-v1:gift:1.jpg…gift:5.jpg`. `gift:order` задаёт номера фото по порядку находок. Повторный просмотр подарка не прибавляет прогресс.

`gifts.ts` хранит координаты, подписи и ссылки на фотографии. `vite.pages.config.mjs` добавляет пять JPG в локальную сборку Pages. `postcard.ts` рисует пиксельную поляну на Canvas, ведёт снежинки и световые следы по спирали, собирает частицы в конверт и раскрывает письмо с прокручиваемым текстом в DOM. Этапы отменяются при выходе, а сокращённое движение сразу показывает открытку.

### Отладочные переходы

После штатного входа F2 или пять быстрых касаний названия открывают компактный список из 17 сцен Невы и 13 этапов кухни. `debug-session.ts` задаёт ID и подписи. `debug-menu.ts` приостанавливает открытую игру и создаёт отдельный iframe. «Выйти» возвращает игру и фокус. При выборе новой сцены старый iframe удаляется вместе с его состоянием, анимациями, звуком и обработчиками. Самостоятельно открытый адрес с `debugScene` проходит обычный вход.

`debug-preview.ts` вызывает `newGame()` с нужной картой и координатами, отмечает предшествующие квесты, задаёт сюжетные флаги, обновляет страницы событий и запускает выбранное событие через `runEventBlocking()` либо вызывает сцены напрямую. Этапы кухни получают самостоятельное локальное состояние. Предпросмотр блокирует запись и чтение игровых слотов, запись настроек и выдачу значков и снежинок. Ключи основного прохождения общие с прежней версией.

## Нева · полный маршрут и события

Вместо единого реестра sceneId используются `maps[].id`, локальный `events[].id` и индекс `pages[]` от нуля. Ниже запись **карта/событие/страница** обозначает адрес в `demo/project.json`. Q — `quests[].id`. Строка указывает начало страницы. Включены фоновые диалоги, повторные входы и пустые страницы, отключающие автостарт.

`src/engine/scenes/map-runtime.ts` → `loadMap()`, `refreshPage()`, `refreshAllPages()` выбирают последнюю подходящую страницу. `src/engine/scenes/map.ts` → `handleMapTap()`, `checkActionTrigger()` обрабатывают действия. `src/engine/interpreter/interp.ts` → класс `Interp`, методы `runList()`, `exec()`, `testCond()`. В `src/engine/interpreter/commands/flow.ts:174` команда script ждёт возвращённый Promise. Переезд между картами выполняет transfer в `src/engine/interpreter/commands/world.ts:15`. Диалоги text обслуживают `src/engine/message.ts` и `js/runtime/messages.js`.

| Q | Глава из demo/objectives.json | Цель в demo/project.json | Маркер карта/событие |
|---|---|---|---|
| 1 | 1 · Где мы вообще находимся? | Прогуляйтесь по Мойке вместе с Машей | 1/— |
| 2 | 2 · Ожидание флота | Перейдите Красный мост и найдите экскурсовода у воды | 1/5 |
| 3 | 2 · Ожидание флота | Пройдите к спуску справа от места встречи | 1/6 |
| 4 | 3 · Морской таможенный контроль | Спуститесь по ступеням и поговорите с моряком | 2/1 |
| 5 | 4 · Капитан Гриша | Поговорите с папой | 3/1 |
| 6 | 5 · Приплыли | Узнайте у мамы, почему мы остановились | 3/2 |
| 7 | По рекам и каналам | Лодка снова на ходу. Пообщайтесь с пассажирами | 3/— |


`js/quests.js` связывает завершение цели с `nextQuestIds` и `autoStartNext`. Q1 начинается после переписки. Q7 остаётся активной после развязки. Для коллекции зачётные цели — 1, 3, 4, 5, 6.

| ID | Строка | Событие | Запуск | Последовательность |
|---|---:|---|---|---|
| 1/1/0 | 4479 | Сцена 1 | auto | phone() → questStart1 → self A → save() |
| 1/1/1 | 4511 | Сцена 1 | action self A | отключение auto |
| 1/2/0 | 4534 | Сцена 2 | auto S1 | диалог → self A → save() |
| 1/2/1 | 4571 | Сцена 2 | action self A | отключение auto |
| 1/3/0 | 4594 | Сцена 3 | auto S2 | диалог → self A → save() |
| 1/3/1 | 4631 | Сцена 3 | action self A | отключение auto |
| 1/4/0 | 4654 | Сцена 4 | auto S3 | ring() → диалог → gps() → диалог → questComplete1 → self A → save() |
| 1/4/1 | 4745 | Сцена 4 | action self A | отключение auto |
| 1/5/0 | 4768 | Встреча | action | диалог |
| 1/5/1 | 4789 | Встреча | action Q2 | диалог → fleet() → badge(3) → диалог → questComplete2 → save() |
| 1/6/0 | 4870 | Лестница | action Q3 | questComplete3 → карта 2 (7, 2) |
| 1/6/1 | 4902 | Лестница | action Q4 | карта 2 (7, 2) |
| 1/10/0 | 4932 | Турист | action | диалог |
| 1/11/0 | 4961 | Художница | action | диалог |
| 1/12/0 | 4990 | Студент | action | диалог |
| 1/13/0 | 5019 | Бариста | action | диалог |
| 1/14/0 | 5048 | Поэт | action | диалог |
| 1/15/0 | 5077 | Петербуржец | action | диалог |
| 1/16/0 | 5106 | Друг Вити | action | диалог |
| 1/17/0 | 5135 | Витя | action | диалог |
| 1/18/0 | 5164 | Экскурсовод | action | диалог |
| 2/2/0 | 8588 | Наверх | action Q4 | карта 1 (27, 15) |
| 2/1/0 | 8618 | Моряк | action Q4 | диалог → board() → badge(4) → questComplete4 → карта 3 (7, 10) |
| 3/1/0 | 10273 | Папа | action | диалог |
| 3/1/1 | 10294 | Папа | action Q7 | диалог → waves() → save() |
| 3/1/2 | 10323 | Папа | action Q5 | cruise() → диалог → ветка GPS → диалог → waves() → badge(5) → stop() → questComplete5 → save() |
| 3/2/0 | 10419 | Мама | action | диалог |
| 3/2/1 | 10440 | Мама | action Q6 | диалог → badge(8) → badge(10) → диалог → weeds() → badge(9) → диалог → resume() → questComplete6 → save() |
| 3/3/0 | 10557 | Витя | action | диалог |
| 3/4/0 | 10586 | Друг Вити | action | диалог |

### Все модальные сцены Невы

`src/demo/scene.ts:118 runScene()` запоминает `ctx.modalWorldPaused`, приостанавливает мир, создаёт DOM с Canvas, изолирует ввод и предоставляет сцене кнопки и кадровый цикл. При выходе снимает обработчики через AbortController, удаляет контейнер и восстанавливает паузу. Вызовы ниже доступны как `window.Neva.<id>()`. Звонок `ring()` и переход «На следующий день» внутри `phone()` не имеют отдельных ID.

| ID | Файл и функция | Содержание |
|---|---|---|
| `phone` | `src/demo/story.ts:6 phone()` | Переписка и смена дня |
| `gps` | `src/demo/story.ts:50 gps()` | После `ring()` (строка 3) и разговора с мамой — выбор точки и повтор до правильного ответа |
| `fleet` | `src/demo/voyage.ts:299 fleet()` | Ожидание флота у экскурсовода 1/5, не у фонового NPC 1/18 |
| `board` | `src/demo/voyage.ts:465 board()` | Посадка с причала прямо в семейный катер при помощи моряка |
| `cruise` | `src/demo/voyage.ts:896 cruise()` | Городская поездка после выбора папы |
| `waves` | `src/demo/arcade.ts:169 waves()` | Волновой апокалипсис, 36 с. Повтор в Q7 не запускает stop |
| `stop` | `src/demo/voyage.ts:924 stop()` | Выход в залив и остановка |
| `weeds` | `src/demo/arcade.ts:459 weeds()` | Водорослевый кризис после выбора мамы |
| `resume` | `src/demo/voyage.ts:951 resume()` | Возобновление движения, затем завершение Q6 |

`src/demo/arcade-model.ts` содержит класс `WaveRun`, трассу `crests`, класс `WeedPull` и функции `strands()`, `pickFrond()`, `pullComplete()`. Ввод и отрисовка отделены от модели в `src/demo/arcade.ts` — `surface()`, `position()`, `waveField()`, `propeller()`, `drawFrond()`, `drawHand()`.

### Слои и персонажи

Карты 1 «Набережная Мойки» (36×18), 2 «Гранитный спуск» (16×12), 3 «На Неве» (16×12) используют клетки 48×48, индекс `y * width + x`. В `src/engine/scenes/map-runtime.ts:178 prerenderMap()` готовятся нижние слои ground, decor, decor2 и верхний over. Проходимость отдельно задаёт passOv. В `src/engine/render-glue.ts:126` объекты сортируются по приоритету below/same/above, затем по вертикальной позиции ry. Поверх карты работают хуки рендера, DOM-интерфейс и модальные сцены.

Листы 9×4 читаются по строкам вниз, влево, вправо, вверх. Столбцы 0–3 — шаги, 4 — покой, 5 — моргание, 6 — телефон, 7 — взаимодействие, 8 — сидение. Метаданные в `demo/assets.json`, эмоции диалогов выбирает поле face. В `src/engine/scenes/map-runtime.ts` см. `walkFrame()`, `syncFollowers()`, `updateFollowers()`. Для постановочных кадров `src/demo/voyage.ts:74 person()` самостоятельно вырезает кадр по направлению и номеру позы.

### Катера по этапам

- **Набережная и ожидание.** В `src/demo/world.ts:8 attachNeva()` вода на картах 1 и 2 анимируется сдвигом полос изображения. У сцены fleet свой фон. В `src/demo/voyage.ts` функция `play()` (23) синхронизирует кадры и реплики, `river()` (143) рисует реку, `granite()` и `lamp()` — берег. `streetJokes` (292) задаёт перемешиваемые эпизоды. В течение 19,5 с показываются прохожие и прибытие катеров родителей и друзей.
- **Ожидание и подход.** В `fleet()` экскурсионный `boat3` с `tourCrew` проходит один. С 13,6 с семейный катер с родителями подходит слева, катер Вити с `friendsCrew` справа. Моряк и его шлюпка впервые появляются на карте 2. `wetBoat()` применяет к корпусу, пассажирам и следу общий поворот. Ближний борт перекрывает сидящих пассажиров.
- **Игровой причал.** `attachNeva()` на карте 2 вызывает `mooredHull()` для деревянной лодки и семейного катера. Моряк остаётся интерактивным событием 2/1. Позиции катеров расположены по разные стороны спуска.
- **Посадка.** В `board()` моряк помогает детям по очереди спуститься прямо в семейный катер. Для позы вправо используются две вырезки `sailor.png`, поскольку обувь на листе находится за границей строки. Жест привязан к запястью. Движение персонажей непрерывное. `rearSeats` задаёт точки завершения прохода и размеры отдельных `neva-seated-grisha.png` и `neva-seated-masha.png` в координатах корпуса 1280×640 для двух мест рядом на диване. `rearPassenger()` масштабирует координаты 1280×640 вместе с корпусом и ограничивает сидячую позу по шву спинки дивана от (169, 270) до (311, 450). При ходьбе это ограничение не применяется. Посадка одинакова в `board()` и через `familyPassengers()` в `travelling()`, `passage()` и `paintDeck()`. Ближний борт перекрывает ноги.
- **Поездка.** В том же файле `sternView()` (564), `travelling()` (614), `passUnderBridge()` (857) отвечают за корму, боковой проезд и мост. `gulf()` (650), `passage()` (715), `dissolve()` (773) — залив, траектории и переход к палубе. `paintDeck()` (796) вызывается также из world.ts на карте 3. До Q6 видна река, при активной Q6 — стоянка, после Q6 — движение по заливу. В поездке и на палубе катер Вити держится справа, в `passage()` идёт по дальней полосе.
- **Разговоры.** `deckSeats` (789) хранит зоны пассажиров. `src/demo/deck.ts:9 attachDeck()` ограничивает ходьбу, совмещает DOM-кнопки с зонами и запускает события 1–4 карты 3. Подсветка зависит от Q5 и Q6.

## Gingerbread House

`src/demo/kitchen.ts → kitchen(view, resume, gift, home, debugStage?)` создаёт локальное состояние. `names` задаёт заголовки, `render()` выбирает UI по stage, `action()` обрабатывает кнопки. `go()` меняет этап, сбрасывает n и таймер духовки, сохраняет состояние и обновляет экран. `tick()` ведёт время и выбирает отрисовку в `hearth.ts` или `ginger-finale.ts`. При смене страницы `snowy.ts → show()` вызывает очистку текущей сцены меню. Для собранного домика `ginger-art.ts` готовит основы под сменные окна из исходной текстуры и рисует окно вместе со стеной в её перспективе.

| stage | Строка case в src/demo/kitchen.ts | Экран и переход |
|---|---:|---|
| 0 | 145 | Вступление → Начать |
| 1 | 154 | Тесто — пять ингредиентов, шесть перемешиваний → Раскатать |
| 2 | 169 | Выкройка — восемь деталей и форма окон → Достать противень |
| 3 | 178 | Духовка — восемь мест, запуск таймера, с 9 с можно достать, после 12 с предупреждение |
| 4 | 198 | Сборка — восемь установок → Украсить |
| 5 | 212 | Украшение — после первой отметки доступны Отменить и Готово |
| 6 | 225 | Праздничный вечер — показ результата |
| 7 | 231 | Судьба домика — keep → 8, break → 9 |
| 8 | 240 | Домик спасён → 10 через пять секунд |
| 9 | 247 | Пряничный салют — разрушение → 10 через пять секунд |
| 10 | 250 | Итог по stateEnding, снежинка, выход или повтор с 0 |
| 11 | 265 | Отладочный этап подарка → Открыть подарок |
| 12 | 268 | Письмо из `src/demo/letter.ts`, подстановка через textContent |

**Сборка.** `hearth.ts` хранит восемь `pieces`, а `ginger-house.ts` — `targets`. `kitchen.ts → coords()` переводит указатель в сетку 240×160, радиус установки 32. `ginger-art.ts → loadGingerArt()` декодирует прозрачные спрайты из `demo/art/gingerbread/`. `drawGingerPart()` рисует выкройку, противень и остаток деталей. `assembleGingerPart()` ставит стены и крышу под нужным углом, `paintHouse()` добавляет выбранные окна и разводит те же растровые детали в салюте.

**Декор.** `treats` сохраняет старые индексы. «Печенье» добавлено в конец. `drawGingerTreat()` использует вырезки с двух листов. Глазурь остаётся линией указателя. Формат Mark — [индекс, x, y, цвет, продолжение линии?]. Отмена убирает целую линию или один предмет. Украшение, финал и обложка используют общую `paintHouse()`. Финал масштабирует её целиком, сохраняя положения отметок.

**Графика.** Листы и референс готового домика находятся в `demo/art/references/`, отдельные спрайты — в `demo/art/gingerbread/`. `hearth.ts` рисует приготовление, сборку, украшение, обложку и подарок. `ginger-finale.ts` рисует этапы 6–10 отдельным широким планом кухни. Стол перекрывает нижнюю часть спрайтов, композиция домика рисуется поверх столешницы. `winter-sprites.ts → winterSprite()` кэширует зимних героев в Canvas.

## Сохранения и переменные

| Ключ localStorage | Содержание |
|---|---|
| `rpgatlas_neva-grisha-masha-v1_save_<slot>` | 0 — автослот, 1–3 — ручные. Данные прохождения и метка ts |
| `rpgatlas_neva-grisha-masha-v1_options` | Настройки движка, включая звук. См. `src/engine/state/player-options.ts` |
| `snowy-love-v1:neva-grisha-masha-v1:<Q>` | Отметка зачётной цели Невы |
| `snowy-love-v1:story:<id>` | Награда за целую историю |
| `snowy-love-v1:gingerbread-house-v1:run` | JSON с stage, n, shape (круг, квадрат, сердце), marks, start (Date.now при запуске духовки) |
| `snowy-love-v1:gingerbread-house-v1:time` | Время последней записи, на этапе 10 равно 0. Продолжаются только этапы 0–9. Подарок не пишет run |
| `snowy-love-v1:motion`, `snowy-love-v1:full` | Анимации и полный экран |
| `snowy-love-v1:gift:1.jpg…gift:5.jpg`, `snowy-love-v1:gift:order` | Найденные подарки и порядок воспоминаний |

`src/platform/browser/save-repository.ts` содержит `BrowserSaveRepository`, `saveKey()`, `optionsKey()`. В `src/engine/state/save.ts` находятся `slotInfo()`, `loadSlots()`, `autosaveNow()`, `saveLoadMenu()`, `applySave()`. В main.ts `Neva.save()` вызывает autosaveNow. В `src/demo/collection.ts` функции `read()` и `write()` обслуживают ключи коллекции, `latest()` и `mostRecent()` выбирают продолжение по времени. `award()` требует все зачётные цели Невы в одном прохождении. `completeStory()` фиксирует награду Невы и кухни, `giftProgress()` читает пять отметок комнаты, а `rewards()` собирает три ячейки финала.

- `G.quests[id].status` определяет доступные страницы. `G.selfSw` хранит локальный A для событий 1–4 первой карты.
- `src/demo/world.ts:20–30` при активной Q1 увеличивает `G.vars[5]`. Переключатели `G.switches[1..3]` срабатывают по шагам G.steps или тикам прогулки, что наступит раньше. S1 — 3/300, S2 — 8/650, S3 — 14/1000. Затем вызывается refreshAllPages().
- `src/demo/scene.ts:98 badge()` отмечает значок в `G.inv.item[id]` и увеличивает `G.vars[1]` один раз. `src/demo/story.ts:93` записывает попытки GPS в `G.vars[2]` для реплики папиной сцены. `src/demo/arcade.ts:307–308` сохраняет столкновения в `G.vars[3]` и пройденные волны в `G.vars[4]`.

## Ассеты

`js/assets.js` → `loadExternalAssets()`, `bindExternalAssets()` связывают имена asset:type/name из `demo/assets.json` с индексами `demo/project.json → assets.tiles`. Для атласа meta.rect выделяет прямоугольник. Индексы иллюстраций Gingerbread House добавлены после существующих. Прямые загрузки и CSS дополняют каталог.

`src/demo/scene.ts:6 loadArt()` декодирует отдельные PNG, сохраняет их в images для `art()`, зеркалит boat1 и boat3. Ключ `MAIN_CRUISER` собирается в памяти в порядке глубины. Сначала корпус и дальнее кресло с диваном, затем водитель, ближнее кресло, пассажирка и борт. `neva-cruiser-near-seat.png` использует ту же геометрию кресла с увеличением в ближнем плане. Четыре независимые позы `demo/art/neva-seated-{father,mother,grisha,masha}.png` нарисованы для ракурса сверху и сбоку (индексы 1180–1183). Для переднего ряда `loadArt()` задаёт прямоугольники (592, 113, 222, 206) и (695, 247, 185, 210) на полотне корпуса. Размеры отдельных PNG указаны в `demo/assets.json`. Поверх спины каждого взрослого повторно выводится фрагмент существующей спинки. Предыдущие PNG pilot, front-passenger и rear-passengers не загружаются через loadArt(). Источник корпуса — `demo/art/references/neva-cruiser.jpg` (1000042557.jpg).

Все имена ниже относительно `demo/art/`. Перечень включает и файлы на диске без подтверждённого показа в текущих сценах.

- **Меню и обложки** — `love.webp`, `neva-sunset.webp`, `secret.webp`, `winter.webp`.
- **Карты, фон, GPS и вода** — `atlas.png`, `cabin-map.png`, `gps.png`, `gulf.png`, `panorama.png`, `pier-map.png`, `summer.png`, `town-map.png`, `water.png`, `wave-water.png`.
- **Катера и ракурсы** — `neva-cruiser*.png` (ракурсы и слои семейного катера), `neva-seated-*.png` (семья), `boat-top0.png`, `boat-top1.png`, `boat0.png`, `boat1.png`, `boat2.png`, `boat3.png`, `voyage-crew.png`, `voyage-empty.png`, `voyage-friends.png`, `waves-crew.png`.
- **Винт и водоросли** — `kelp0.png`, `kelp1.png`, `kelp2.png`, `propeller.png`.
- **Эмоции и портреты** — `artist-face.png`, `barista-face.png`, `father-face.png`, `friend-face.png`, `grisha-angry.png`, `grisha-annoyed.png`, `grisha-blush.png`, `grisha-calm.png`, `grisha-face.png`, `grisha-happy.png`, `grisha-neutral.png`, `grisha-surprised.png`, `grisha-worried.png`, `guest-face.png`, `guide-face.png`, `local-face.png`, `masha-angry.png`, `masha-annoyed.png`, `masha-blush.png`, `masha-calm.png`, `masha-face.png`, `masha-happy.png`, `masha-neutral.png`, `masha-surprised.png`, `masha-worried.png`, `mother-face.png`, `poet-face.png`, `sailor-face.png`, `student-face.png`, `tourist-face.png`.
- **Листы персонажей** — `artist.png`, `barista.png`, `father.png`, `friend.png`, `grisha.png`, `guest.png`, `guide.png`, `local.png`, `masha.png`, `mother.png`, `poet.png`, `sailor.png`, `student.png`, `tourist.png`.

В `css/snowy.css` подключены winter.webp и secret.webp, в `src/demo/snowy.ts` — love.webp, в collection.ts — neva-sunset.webp. В `css/demo.css` используются summer.png и `demo/fonts/PressStart2P-Regular.ttf`, лицензия `demo/fonts/OFL.txt`. Для волн используется `neva-cruiser-overhead.png` с Гришей у руля по сюжету. `sternView()` обрамляет след растровой вырезкой `neva-cruiser-aft-rail.png`. Для поездки используется семейная композиция из `MAIN_CRUISER` и двух сидячих спрайтов. Звук сцен создают `src/demo/scene.ts sound()`, `js/sfx.js` и `src/demo/kitchen.ts bell()` через Web Audio.
