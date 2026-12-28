# Петербург в браузере

Город в масштабе 1:1 с оружием и реакцией прохожих.

Основа: игра [ptikh.net/spb](https://ptikh.net/spb), код и модели города принадлежат её автору. Здесь добавлены стрельба (`src/weapon.js`), поведение людей после попаданий (`src/people.js`), следы (`src/pools.js`), физика заноса с автоматической коробкой (`src/drive.js`) и low poly 911 со звуком мотора (`src/porsche.js`).

Карта: © участники [OpenStreetMap](https://www.openstreetmap.org/copyright), лицензия ODbL.

## Запуск

Нужен Node.js 22.

    npm start

Игра откроется на http://localhost:5188. Коммит в `main` сам собирает и обновляет сайт.
