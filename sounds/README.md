Записи с OpenGameArt и Freesound, лицензия CC0:

- `*-shot-*.m4a`: The Free Firearm Sound Library (Bersa, AR-15, Mossberg), https://opengameart.org/content/the-free-firearm-sound-library
- `pistol-magazine*.m4a`, `pistol-bolt.m4a`: https://opengameart.org/content/handgun-reload-sound-effect
- `rifle-magazine*.m4a`, `rifle-bolt.m4a`: https://opengameart.org/content/gun-reload-sounds
- `shotgun-shell-*.m4a`, `shotgun-pump.m4a`: https://opengameart.org/content/shotgun-reload-sound-effects
- `casing-*.m4a`: https://freesound.org/people/GrayJoy/sounds/210102/
- `shotgun-casing-1.m4a`: https://freesound.org/s/620929/ (Metrolynn), `shotgun-casing-2.m4a`: https://freesound.org/s/436070/ (rammbostein)
- `car-engine.m4a` (мотор), `car-loops.m4a` (клаксон), `car-start.m4a`, `car-handbrake.m4a`: The Dyno Sessions: 190E (Chippy569), Mercedes-Benz 190E 16V на испытательном стенде, https://freesound.org/people/Chippy569/packs/9658/
- `car-loops.m4a` (шины): https://freesound.org/s/71738/, https://freesound.org/s/71740/, https://freesound.org/s/76804/ (audible-edge)
- `car-loops.m4a` (дорога): https://freesound.org/s/237374/ (squareal)
- `car-gear-*.m4a`: переключение передач ИЖ-412, https://freesound.org/s/880991/ (Mihacappy)

- `crash-big-1.m4a`: https://freesound.org/s/592388/, `crash-big-3.m4a`: https://freesound.org/s/449062/ (настоящая авария, записана из салона)
- `crash-big-2.m4a`, `crash-big-4.m4a`, `crash-mid-*.m4a`, `crash-glass-2.m4a`, `crash-glass-3.m4a`: фонотека USC, https://freesound.org/s/675911/, https://freesound.org/s/675901/, https://freesound.org/s/675475/, https://freesound.org/s/675854/ (craigsmith)
- `crash-glass-1.m4a`: https://freesound.org/s/877216/
- `exhaust-pop-1.m4a`: https://freesound.org/s/385935/, `exhaust-pop-2.m4a`, `exhaust-pop-3.m4a`: https://freesound.org/s/675723/ (craigsmith), `exhaust-pop-4.m4a`…`exhaust-pop-8.m4a`: антилаг, https://freesound.org/s/797835/, `exhaust-bang-*.m4a`: хлопки https://freesound.org/s/675723/ (craigsmith) вместе с выстрелом Bersa из библиотеки выше

`car-loops.json` говорит, где в `car-loops.m4a` лежит каждая петля. `car-engine.json` хранит начало каждого рабочего цикла мотора в `car-engine.m4a`: по ним `src/car-engine.js` берёт кусок записи с нужными оборотами.

Из длинных записей вырезаны отдельные звуки, громкость, спад и тембр сведены под игру.
