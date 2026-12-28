# Петербург в браузере

Город в масштабе 1:1 с оружием и реакцией прохожих.

Основа: игра [ptikh.net/spb](https://ptikh.net/spb), код и модели города принадлежат её автору. Здесь добавлены стрельба (`src/weapon.js`), поведение людей после попаданий (`src/people.js`) и следы (`src/pools.js`).

Карта: © участники [OpenStreetMap](https://www.openstreetmap.org/copyright), лицензия ODbL.

## Запуск

Нужен Node.js 22.

    npm start

Игра откроется на http://localhost:5188. Коммит в `main` сам собирает и обновляет сайт.
