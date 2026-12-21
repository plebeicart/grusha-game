# Точечная полировка · 20.12.2026

Изменения локальные, только в /home/sasha/grusha-game. Нового полного ремастера нет. Движок, команды глав, тексты диалогов, условия квестов, id наград и пространство сохранений neva-grisha-masha-v1 сохранены. Публикация не выполнялась.

## Результат

- 30 портретов очищены по основному связному силуэту, приведены к 128×128. Отдельный мусорный пиксель больше не уменьшает моряка. Эмоции героев имеют общую линию глаз; исходная рисовка сохранена.
- Старые боковые лодки отражаются один раз при загрузке, носом вправо. Отрицательный масштаб отражает лодку и след вместе. В волнах используется вид сверху, носом вверх по курсу; брызги идут за кормой.
- Семья и друзья изображены сидящими в цельных композициях. Папа и дядя Лёша управляют своими лодками. На палубе нет свободной ходьбы: кнопки разговоров 1–4 вызывают прежние события. Сюжетная кнопка выделена рамкой. Сохранены меню, повтор волн и Continue. Ракурс палубы вписан без растяжения из 2:1 в 4:3.
- При посадке используются два монтажных ракурса; ходячие кадры больше не пересекают кресла и мотор. cruise/stop/resume переключают реплики кнопкой «Дальше»/Enter, с сохранением времени визуальных переходов. Вода и лёгкое покачивание продолжаются при ожидании.
- GPS использует подготовленную художественную карту с Невой, каналами, кварталами, мостами и ориентирами. Компактные номерные маркеры показывают ошибку и успех. Верный индекс 2, попытки и награды прежние. Точка 4 смещена на воду Невы.
- Водоросли вытягиваются с длительным натяжением наружу, а не снимаются кликом. На металлическом винте нет лица. Три вида естественных растений, плавная деформация, вода, пузырьки, прогресс, находки и комментарии. Альтернатива — удержание «Снять»/пробела/Enter/Z. 15 вытягиваний по 1,45–1,99 с плюс прицеливание: ориентир 30–45 с, без жёсткого таймера. Отмена указателя, blur и hidden снимают незавершённое натяжение.
- Исправлена выборка воды: гранитная набережная больше не попадает в текстуру аркад. В сюжетной остановке растения находятся у кормового винта.

## Изменённые и добавленные файлы

| Файлы | Изменение |
|---|---|
| src/demo/main.ts | Подключение адаптера палубы |
| src/demo/deck.ts (новый) | Кнопки разговоров, клавиатура и блокировка ходьбы |
| src/demo/scene.ts | Предзагрузка новых ресурсов, однократное отражение старых лодок, явное снятие блокирующих слушателей |
| src/demo/voyage.ts | Посадка, цельные композиции, интерактивные реплики, вода и общая постановка палубы |
| src/demo/world.ts | Постановка вместо спрайтов на карте 3 |
| src/demo/story.ts | Художественная карта, маркеры и обратная связь |
| src/demo/arcade.ts | Вид лодки сверху, новая очистка винта, растровые растения |
| src/demo/arcade-model.ts | WeedPull и проверка движения наружу |
| css/demo.css | Рамка портрета, панель разговоров, выделение цели и мобильные кнопки |
| demo/assets.json, demo/project.json | Иллюстрации зарегистрированы на новых индексах 1132–1138, занятые индексы и события сохранены |
| demo/art/*-face.png | 14 базовых портретов: artist, barista, father, friend, grisha, guest, guide, local, masha, mother, poet, sailor, student, tourist |
| demo/art/{grisha,masha}-{neutral,happy,surprised,annoyed,worried,blush,calm,angry}.png | 16 эмоциональных портретов |
| demo/art/boat-top0.png, boat-top1.png, water.png | Уточнённые обрезки лодок сверху и чистой воды |
| demo/art/gps.png | Подключённая готовая карта |
| demo/art/voyage-crew.png, voyage-friends.png, propeller.png, kelp0.png, kelp1.png, kelp2.png | Новые цельные композиции и материалы головоломки |
| assets/visual-source/portrait-originals/*.png | 30 исходников до нормализации, для повторяемости и отката |
| assets/visual-source/voyage-crew.png, voyage-friends.png, propeller-kelp.png | Сохранённые результаты встроенного image_gen |
| scripts/neva-portraits.py, neva-polish-art.py | Точечная воспроизводимая сборка, без перезаписи карт |
| scripts/neva-review.py, tests/neva-canvas-recorder.cjs | Необязательная диагностическая растеризация команд реальных сцен через Cairo |
| tests/neva-story.test.js | Кампания с новым адаптером палубы, сохранениями и контролем обработчиков |
| tests-unit/neva-arcade.test.ts | Проверки натяжения, отмены и независимости от FPS |
| tests-e2e/neva.spec.mjs | Обновлённый сценарий с кнопками разговоров, настоящим вытягиванием, удержанием и новыми снимками |
| js/patch-notes.js | Запись перед прежними, история сохранена |
| docs/PROJECT_STATE.md, ARCHITECTURE.md, CONTENT_GUIDE.md | Текущее состояние и правила новых адаптеров/ресурсов |
| qa/neva-polish/README.md, *.png | Этот отчёт, портреты до/после и диагностические кадры |

## Проверка

Typecheck, lint и production build проходят. Unit: 102 файла, 1395 тестов прошли. Программное прохождение кампании — 3/3: главы, переходы, автослот, ручной слот, загрузки, все 11 наград, первая и многократная попытка GPS, повтор волн, отсутствие остаточной паузы и слушателей. При разговоре на палубе координаты игрока остаются фиксированными. DOM, Canvas и звук здесь заменены тестовыми объектами.

`npm test`: 34 верхнеуровневых результата прошли, 3 файла не завершились из-за невозможности запуска Chromium: dungeon-depths-pack, village-countryside-pack, world-map-pack. При отдельном запуске каждого подтверждена та же ошибка sandbox_host_linux.cc: shutdown: Operation not permitted, а не несовпадение изображения/ожидания.

`npm run test:e2e -- neva`: webServer не смог запуститься. Vite dev отдельно возвращает listen EPERM на 127.0.0.1:5173. После сообщения пользователя о Full Access повторены оба запуска: ошибки остались. Разрешённый пользователем запуск Vite вне sandbox был автоматически отклонён политикой sandbox_approval: false. Браузерное прохождение и проверка CSS/касания/F3 в текущей сессии не выполнены.

Портреты просмотрены на контрольных листах portraits-before.png и portraits-after.png. Девять файлов neva-*-diagnostic.png растеризованы из реальных команд Canvas через Cairo: fleet, board, cruise, stop, resume, waves, weeds, gps, deck. Просмотрены посадка, стабильная перспектива, расположение винта, маркеры и перекрытие мостом. Это **не браузерные скриншоты**; в них нет DOM-кнопок и диалоговых окон, шрифт Cairo может отличаться.

Повтор диагностической проверки (не требует сокетов):

```sh
NEVA_CAPTURE=1 node tests/neva-story.test.js
python3 scripts/neva-review.py
```

Python-скрипты требуют Pillow, растеризация дополнительно pycairo. Они не нужны для запуска самой игры.

## Что проверить позже

После применения прав к исполняющему процессу: один браузерный `npm run test:e2e -- neva`, затем осмотр портретов в настоящих диалогах, кнопок палубы и водорослей на 390 px, жестов отмены и повторного входа, F3, меню и Continue. Прослушивание звука, оценка FPS и размера сенсорных целей на реальном телефоне остаются отдельной проверкой. Темп очистки можно уточнить по реальному прохождению. География карты остаётся художественной; композиции лодок фиксированные, с лёгким покачиванием, а не покадровой анимацией пассажиров.

## Происхождение новых изображений и промпты

Использован встроенный image_gen, без CLI/API-ключа. Референсы — только текущие игровые лодки и листы персонажей из demo/art. Личные фотографии, соседние проекты и прежние генераторы не использованы. Готовая gps.png уже находилась в assets/visual-source до этой работы. Необработанные результаты сохранены в assets/visual-source; финальные обрезки находятся в demo/art. Сырые исходники и qa не входят в Vite passthrough.

### voyage-crew.png

```text
Use case: illustration-story. Production asset for an existing pixel RPG, a single transparent cutout of the existing white motorboat with navy blue inflatable gunwales, cream seating and stern outboard motor, carrying exactly four characters. Image 1 is boat design reference; images 2-5 are character identity and pixel style references, each a sprite sheet (use one person, not repeated). Make a beautiful detailed pixel art cinematic composition, high three-quarter side view looking down into cockpit, bow pointing RIGHT and motor at LEFT. Father, grey short hair blue button shirt dark trousers, naturally seated at the forward starboard helm with hands holding visible steering wheel behind windshield. Mother brown wavy hair brown jacket light blouse, seated on rear bench left. Grisha short dark brown hair white shirt black sleeves grey shorts, Masha shoulder length chestnut hair black top denim shorts, seated side by side on middle passenger bench. Natural bent knees, feet in footwell, backs supported, correct unified perspective, integrated occlusion by seats and near gunwale. Preserve recognizable existing chibi faces and outfits, no pasted game sprites. Whole boat fits with clear transparent margin all around. Wide landscape 3:2 canvas; no water, no background, no text, no props, no extra characters. Muted cream, slate navy, soft warm summer illumination, crisp detailed pixel art matching existing boat. Physically logical seats; no sitting on motor, seat backs, dashboard or hull rim. This composition will be bobbed as one coherent unit in the game.
```

### voyage-friends.png

```text
Use case illustration-story. Transparent cutout sprite of the same brown motorboat in reference 1 with exactly two naturally seated existing pixel RPG characters from sheets 2 and 3. Preserve brown wooden look, windshield, cream seats, outboard motor with 50 at stern. Three-quarter SIDE view, entire boat bow pointing RIGHT and stern motor at LEFT. Man in beige cap, beard, cream shirt brown trousers seated at forward helm RIGHT with hands on steering wheel. Blonde woman with teal blouse beige trousers seated in passenger seat behind him LEFT, holding small camera at chest. Use the identities from sheets, detailed crisp pixel art chibi style, muted palette matching boat. Integrated physically convincing perspective, bent knees, feet in footwell, seated on seat cushions not backs. One composed boat asset, wide landscape framing. Genuine transparent background, no drop shadow, no grey halo, no water, no background, no text except 50 on motor, no extra people.
```

### propeller-kelp.png → propeller.png, kelp0–2.png

```text
Use case: stylized-concept. A game asset atlas, 2 columns by 2 rows, each object strictly inside its own equal quadrant with wide transparent gutters, no objects crossing quadrants. Genuine transparent background no glow no halo no shadows. Detailed muted realistic pixel art matching a summer St Petersburg RPG, metal and organic material texture, no cartoon faces or eyes, no text. TOP LEFT: large front-facing three-blade stainless steel boat outboard propeller, circular hub bolt, realistic curved brushed steel blades and dark motor shaft rising vertically behind to top. Face on, blades fill quadrant, muted silver slate metal with glints. TOP RIGHT: a single long broad olive green freshwater aquatic leaf, flexible wavy ribbon with torn natural edges, curves down vertically. BOTTOM LEFT: long brown olive pondweed stem with several narrow elongated translucent leaves, natural organic branching, vertical. BOTTOM RIGHT: deep green feathery freshwater weed frond, thin stem and many soft leaflets, vertical. This is a material atlas for a drag-to-clean propeller minigame. Not decorative icons, not beads, not colourful chains, no outlines around the quadrants.
```

## Финальная полировка катеров (следующий этап)

Новые исходники получены встроенным image_gen, два вызова. Первый промпт: единый прозрачный атлас из трёх видов одного белого катера с синими надувными бортами, двумя отдельными синими передними креслами и общей синей задней скамейкой. Занятый боковой вид носом вправо с папой за правым рулём, мамой рядом и двумя детьми сзади, пустой боковой вид, занятый верхний вид носом вверх. Референсы — текущие voyage-crew, boat-top0, boat0. Второй промпт: только поверхность воды Невы сверху, приглушённый зелёно-синий пиксельный рисунок, естественная рябь и световые блики, без берега и зданий. Исходники `assets/visual-source/parents-final.png` и `wave-water.png`, рабочие `demo/art/voyage-crew.png`, `boat0.png`, `boat2.png`, `boat-top0.png`, `wave-water.png`. Сборка нарезки дополнена в `scripts/neva-polish-art.py`.

Скриншоты настоящего Chromium: `final-deck-browser.png`, `final-deck-mobile.png`, `final-cruise-mobile.png`, `final-waves-mobile.png`. Загружены сохранения, сформированные программным прохождением; пользовательские слоты не менялись. Проверены на 390 px непосредственное нажатие папы и переход в cruise/waves, сенсорные нажатия дяди Лёши, тёти Иры и мамы, переход в weeds; ошибки страницы отсутствуют, горизонтального переполнения нет. Общая кампания через программные тесты и весь `npm test` 53/53, unit 1395/1395. Первый полный браузерный сценарий остановился на подходе к экскурсоводу, вне изменённых сцен. В тесте добавлено повторение клика по цели при остановке маршрута; итог повторного прогона фиксируется в PROJECT_STATE.

Повтор полного E2E достиг weeds после волн и остановки. Старое фиксированное ожидание вытягивания не выдержало медленного рендеринга. В тесте ожидание заменено на изменение счётчика, пока удерживается указатель/клавиша. Из сохранения главы 5 в отдельном реальном Chromium проверены весь weeds (перетаскивание и удержание), resume, глава 7, перезагрузка и Continue, без ошибок. Единого успешного прогона после этих исправлений не выполнялось, чтобы не повторять уже проверенные участки. Итоговая сборка и статические проверки успешны.
