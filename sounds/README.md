Записи с OpenGameArt и Freesound, лицензия CC0:

- `*-shot-*.m4a`: The Free Firearm Sound Library (пистолет: Bersa, `rifle`: AR-15, `shotgun`: Mossberg, `beretta`: Walther PPQ, `mp9`: ППШ, `apc9`: Carl Gustav M45, `scar`: АК-47, `aa12`: Benelli Nova, `mrad`: Tikka T3, `barrett`: винтовка Мосина), https://opengameart.org/content/the-free-firearm-sound-library
- `pistol-magazine*.m4a`, `pistol-bolt.m4a`: https://opengameart.org/content/handgun-reload-sound-effect
- `rifle-magazine*.m4a`, `rifle-bolt.m4a`: https://opengameart.org/content/gun-reload-sounds
- `shotgun-shell-*.m4a`, `shotgun-pump.m4a`: https://opengameart.org/content/shotgun-reload-sound-effects
- `mrad-bolt.m4a`: собран из трёх записей перезарядки выше
- `casing-*.m4a`: https://freesound.org/people/GrayJoy/sounds/210102/
- `shotgun-casing-1.m4a`: https://freesound.org/s/620929/ (Metrolynn), `shotgun-casing-2.m4a`: https://freesound.org/s/436070/ (rammbostein)
- `car-engine.m4a` (мотор), `car-loops.m4a` (клаксон), `car-start.m4a`, `car-handbrake.m4a`: The Dyno Sessions: 190E (Chippy569), Mercedes-Benz 190E 16V на испытательном стенде, https://freesound.org/people/Chippy569/packs/9658/
- `car-loops.m4a` (шины): https://freesound.org/s/71738/, https://freesound.org/s/71740/, https://freesound.org/s/76804/ (audible-edge)
- `car-loops.m4a` (дорога): https://freesound.org/s/237374/ (squareal)
- `car-gear-*.m4a`: переключение передач ИЖ-412, https://freesound.org/s/880991/ (Mihacappy)

- `crash-big-1.m4a`: https://freesound.org/s/592388/, `crash-big-3.m4a`: https://freesound.org/s/449062/ (настоящая авария, записана из салона)
- `crash-big-2.m4a`, `crash-big-4.m4a`, `crash-mid-*.m4a`, `crash-glass-2.m4a`, `crash-glass-3.m4a`: фонотека USC, https://freesound.org/s/675911/, https://freesound.org/s/675901/, https://freesound.org/s/675475/, https://freesound.org/s/675854/ (craigsmith)
- `crash-glass-1.m4a`: https://freesound.org/s/877216/

- `slide-*.m4a` (подкат): шарканье подошв https://freesound.org/s/329514/ (LPA134) и падение на землю https://freesound.org/s/395324/ (ihitokage)

`car-loops.json` говорит, где в `car-loops.m4a` лежит каждая петля. `car-engine.json` хранит начало каждого рабочего цикла мотора в `car-engine.m4a`: по ним `src/car-engine.js` берёт кусок записи с нужными оборотами.

Из длинных записей вырезаны отдельные звуки, громкость, спад и тембр сведены под игру.
