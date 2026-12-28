# Петербург в браузере

Город в масштабе 1:1 с оружием и реакцией прохожих.

Основа: игра [ptikh.net/spb](https://ptikh.net/spb), код и модели города принадлежат её автору. Здесь добавлены стрельба (`src/weapon.js`, модели в `src/weapon-models.js`, звук в `src/gun-sound.js`, отдача в `src/recoil.js`, прицеливание в `src/aim.js`, бег с оружием в `src/sprint.js`, разброс от бедра и перекрестие в `src/hipfire.js`, перезарядка в `src/reload.js`, дым в `src/smoke.js`, гильзы в `src/shells.js`, ящики с патронами в `src/ammo.js`), поведение людей после попаданий (`src/people.js`), следы (`src/pools.js`), физика машины с автоматической коробкой (`src/drive.js`), столкновения машин и их звук (`src/crash.js`, `src/crash-sound.js`), звук машины (`src/car-sound.js`, мотор в `src/car-engine.js`), следы шин и виды камеры (`src/car.js`), здоровье и урон от падений, наездов и аварий (`src/health.js`), полиция и розыск со звёздами (`src/police.js`, полицейские в `src/police-squad.js`, поиск пути в `src/police-field.js`, погони на машинах в `src/police-chase.js`, их дороги в `src/police-roads.js`, вождение в `src/police-driver.js`), кнопки на телефоне (`src/touch.js`), меню и подсказки (`src/ui.js`).

Физика машины перенесена из [Randomation Vehicle Physics](https://github.com/JustInvoke/Randomation-Vehicle-Physics) (Justin Couch, лицензия MIT, текст в `licenses/randomation-vehicle-physics.txt`).

Модели оружия и обвес: Pichuliru, лицензия CC0, источники в `models/README.md`. Звуки выстрелов и перезарядки: записи с OpenGameArt и Freesound, CC0, источники в `sounds/README.md`.

Карта: © участники [OpenStreetMap](https://www.openstreetmap.org/copyright), лицензия ODbL.

## Запуск

Нужен Node.js 22.

    npm start

Игра откроется на http://localhost:5188. Коммит в `main` сам собирает и обновляет сайт.
