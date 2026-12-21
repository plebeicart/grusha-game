# Архитектура «Приключения на Неве»

Текущий срез 20.12.2026. Корень сайта открывает редактор RPGAtlas, игра открывается через demo.html. Стек TypeScript, классические JS-фабрики, Canvas 2D, DOM/CSS, Web Audio и Vite. Three.js остаётся доступен движку, карты кампании используют 2D. Серверный API не требуется.

## Загрузка и цикл

demo.html загружает js/assets.js, js/runtime/messages.js, js/runtime/input.js, js/sfx.js, js/plugins.js, js/data.js, js/quests.js и js/journal-view.js. window.RPGAtlasDeps связывает их с src/shared/deps.ts.

src/demo/main.ts читает demo/project.json, assets.json, objectives.json, ambient.json, декодирует отдельные ресурсы сцен и назначает window.Neva, RPGATLAS_PROJECT, RPGATLAS_ASSETS и RPGATLAS_GAME_ID. Затем импортирует src/engine/main.ts → boot.ts, подключает кнопки, навигацию и фоновые эффекты. Старые миграции не подключены.

src/engine/loop.ts → startLoop(), loop(now) использует шаг 1000/60 мс и ограничивает накопитель 250 мс. soloHost.tick() ведёт авторитетный мир, render-glue.ts → render() рисует один кадр с интерполяцией. ctx в state/engine-context.ts хранит интерфейс и ссылки сцены. G из state/game-state.ts хранит прогресс. Мир создаётся src/shared/sim/world.ts → createWorld(), одиночный экземпляр доступен через state/default-world.ts.

## Карты, персонажи и камера

demo/project.json имеет meta.version=3 и formatVersion=2. Каждая maps[] содержит уникальный id, name, width, height, tilesetId, слои ground/decor/decor2/over, passOv, shadows, heights, regions и events. Индекс клетки y*width+x, размер 48×48.

js/assets.js → loadExternalAssets(), bindExternalAssets() связывает каталог с project.assets.tiles. Запись каталога содержит type, name, src и meta. Ключ asset:type/name отличается от пути src. Для атласа meta.rect задаёт [x,y,width,height]. Суффиксы .terrain и .pass делают внешний тайл проходимым. Актуальная базовая сборка графики — scripts/neva-sprites.py и scripts/neva-visuals.py. Прежние neva-art.py / neva-story.py нельзя запускать поверх текущей кампании: они перезапишут её визуальные правки. Точечные ресурсы собираются отдельно через neva-portraits.py и neva-polish-art.py; они не пересобирают игровые карты.

src/engine/scenes/map-runtime.ts выполняет loadMap(), prerenderMap(), makeEvRT(), refreshPage(), refreshAllPages(). Последняя подходящая страница события побеждает. Экземпляры событий создаются при входе на карту. Прогресс хранится в G.switches, G.vars, G.selfSw и G.quests.

tilePassable() проверяет границы, зоны, затем passOv (1 проход, 2 блок, 3 уступ, 0 по тайлу). Приоритет ненулевых слоёв decor2 → decor → ground. canEntityPass(), playerStepPassable(), blockingEventAt(), diagonalStepClear() дополняют проверку событиями и правилами движения. startMove(), updateEntityMotion(), walkFrame(), setRoute() и updateRoute() ведут движение. syncFollowers() и updateFollowers() ведут Машу.

src/engine/scenes/map.ts → handleMapTap() находит путь к клетке или соседней клетке NPC. applyPlayerIntent() и checkActionTrigger() обрабатывают действия. input.ts и js/runtime/input.js дают WASD/стрелки, Enter/Z/пробел, Esc/X. src/demo/main.ts передаёт data-action в setTouchAction и снимает удержание при отмене, blur и потере захвата.

Камера в render-glue.ts следует интерполированной позиции игрока, ограничивается картой, учитывает масштаб, тряску и прокрутку. Слои и персонажи рисуются из буферов, эффекты добавляются Plugins.hooks.render. Текущие листы персонажей 864×384, кадр 96×96, 9 столбцов, строки D/L/R/U. meta.animation задаёт walkFrames, idle, blink, phone, interact, sit. Портрет выбирается отдельным ключом facesets.

## Сюжет и прогресс

Событие имеет {id,x,y,name,pages}. Страница содержит cond, charset, dir, moveType, priority, through, trigger и commands. Поддерживаются action, touch, auto и parallel. Условия проверяют переключатели, переменные, selfSw, квесты и отдельные цели.

interpreter/interp.ts → Interp.runList(), exec(), testCond(), callCommonEvent(), callDialogue() выполняет списки. registry.ts и commands/ регистрируют text, choices, if, script, transfer, управление состоянием и эффекты. script получает game из script-api.ts и ожидает возвращённый Promise. Проекты и плагины содержат исполняемый код и должны быть доверенными.

Команда text содержит name, text и face. message.ts и js/runtime/messages.js создают печатающийся диалог. choices поддерживает ветви, project.dialogues — графы. quests.js → RPGAtlasQuests.create(), Quests.start(), advanceObjective(), complete() управляет требованиями, однократными наградами и nextQuestIds. Журнал показывает только существующие состояния квестов.

quest-guide.ts → attachQuestGuide() берёт первую активную цель по порядку objectives.json. src/shared/quest-guidance.ts даёт guidePhase(), routeEntrance(), transferDestinations() и markerPosition(). Текущая цель получает восклицательный знак или стрелку направления. world.ts рисует внешнюю мини-карту с игроком и целью, журнал и значки расположены вне мира.

Три карты — Мойка 36×18, гранитный спуск 16×12, палуба 16×12. Цели 1–6 проходят главы, цель 7 остаётся активной для продолжения. vars 1 — награды, 2 — попытки GPS, 3 — удары волн, 4 — пройденные волны, 5 — время прогулки в шагах мира. switches 1–3 запускают реплики и звонок, selfSw A закрывает повтор auto-сцен. Прогулочные флаги включаются после 3/8/14 шагов либо 300/650/1000 шагов мира с refreshAllPages().

## Сцены, эффекты и мини-игры

src/demo/scene.ts даёт runScene(), art(), sound(), badge() и muteAudio(). Сцена сохраняет modalWorldPaused, блокирует игровой ввод, создаёт собственный Canvas 720×360 и внешние подписи. Все слушатели используют AbortSignal. finally удаляет интерфейс, снимает слушатели, возвращает прежнюю паузу и сбрасывает удержанные клавиши. animate() использует delta time с ограничением 0,1 с после задержек и останавливает время при скрытии вкладки.

| Модуль | Содержание |
|---|---|
| story.ts | Телефон, индикатор набора, уведомления, GPS с неограниченными попытками |
| voyage.ts | Ожидание 19,5 с, две лодки, посадка, параллакс, мост, остановка и продолжение |
| arcade-model.ts | Физика волн с фиксированным шагом, геометрия растений, WeedPull с длительным натяжением наружу |
| arcade.ts | Аркада 36 с, вид катера сверху носом к курсу; металлический винт, растровые растения, перетаскивание и удержание, три слоя и находки |
| deck.ts | Интерактивные области пассажиров, клавиши 1–4, вызов прежних событий через runEventBlocking, блокировка ходьбы на карте 3 |
| ambient-world.ts | Короткие маршруты NPC и расстановка спутницы |
| world.ts | Вода, чайки, панорама, мини-карта, прогулочные триггеры и музыка |

Палуба остаётся картой 3 для совместимости сохранений и событий, но отображается paintDeck() как цельная постановочная композиция семьи и соседнего катера. Свободного перемещения нет; исходные координаты событий сохраняются. Меню и запись работают обычным путём. cruise/stop/resume переключают реплики кнопкой «Дальше» или Enter; вода и покачивание продолжаются при ожидании. На остановке фон берега неподвижен.

loadArt() заранее декодирует иллюстрации и однократно отражает старые боковые boat1/3 носом вправо; boat0/2 уже ориентированы вправо. Композиции voyage-crew/friends уже смотрят вправо; знак масштаба launch отражает весь катер и след вместе. Общий boat-water.ts рисует ватерлинию, отражение и след; мост рисуется последним, поверх всех лодок. paintDeck() задаёт координаты пассажиров в логической системе 768×576, deck.ts привязывает прозрачные DOM-области к тем же координатам при каждом кадре. Ключи иллюстраций neva.*.illustration добавлены в конец project.assets.tiles, занятые индексы не менялись.

Водоросли снимаются после 1,45–1,99 с натяжения, различающегося по id. Достаточное движение наружу определяется относительно ступицы (360,180); отпускание, отмена указателя, blur и hidden снимают незавершённое натяжение. Доступный вариант — удержание кнопки «Снять» или пробела/Enter/Z. Только снятие всех 15 растений выдаёт награду 11 и открывает завершение сцены; винт при очистке не вращается.

js/sfx.js синтезирует аудио через Web Audio. Мир играет спокойную последовательность, мини-игры динамичную. Шумы воды, лодок, крики чаек, сигналы и уведомления синтезируются без внешних записей.

Общие возможности движка сохраняются. anim-glue.ts → playMapAnimation(), scenes/presentation-runtime.ts → showPicture(), tintScreen(), scrollMap(), startTimer(), showBalloon(). Команды presentation.ts управляют музыкой, погодой и камерой. Atlas_Weather из plugins.js поддерживает rain/storm/snow/fog/none. Включённый код плагинов также хранится в project.plugins. Atlas_Core загружается первым.

## Переходы, сохранения и выпуск

scenes/map.ts → transferPlayer() затемняет экран, загружает карту, синхронизирует координаты игрока и спутников, сбрасывает маршрут, проявляет экран и вызывает autosaveNow(). Оба прохода причала имеют priority same, through false, чтобы нажатие останавливало героя рядом и запускало событие.

state/save.ts → buildSavePayload(), autosaveNow(), saveLoadMenu(), applySave(). Автослот 0, ручные 1–3. platform/browser/save-repository.ts → BrowserSaveRepository использует ключи rpgatlas_neva-grisha-masha-v1_save_<slot> и отдельные настройки. Загрузка меняет runEpoch, очищает параллельные запуски и таймеры, восстанавливает мир. Сценический JS-стек не сохраняется, запись делается на устойчивых границах глав.

css/play.css и css/demo.css поддерживают логический экран 768×576 и мобильное масштабирование. Vite собирает три входа и копирует каталоги по js/build-manifest.mjs. base="./" обеспечивает пути GitHub Pages. dist/ — статическая поставка. Публикация требует отдельного разрешения. Проверки и ограничения находятся в PROJECT_STATE.md.

## Геометрия катера и залив · 21.12.2026

`scripts/neva-seating-art.py` восстанавливает детализированные растровые спрайты из сохранённых исходников. Сюжетная композиция взята из boat-story-isometric.png, вид сверху с Гришей за рулём — из ранее созданного boat-waves-seated.png. Области разговоров соответствуют восстановленной композиции. Проверочный вид сверху хранится в boat-story-overhead.png.

В `voyage.ts` городская прогулка `cruise` заканчивается до «Волнового апокалипсиса». Для `stop` и `resume` функция `passage` ведёт два катера по разным дугам. Функция `gulf` рисует панораму, воду и мель. В `paintDeck` активное задание 6 включает стоянку, завершённое — выход на глубину. Функция `dissolve` смешивает кадр путешествия и крупный план палубы. Отражение катеров при стоянке учитывается в `deckSeats`.

`boat-water.ts` отвечает за контакт корпуса с водой. В `arcade.ts` три слоя из 6, 7 и 8 водорослей видны одновременно. Тянуть можно верхний слой, а непрерывное удержание «Снять» переходит к следующей пряди до отпускания или потери фокуса.
