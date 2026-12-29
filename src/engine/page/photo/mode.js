import { vectorLength } from '../../shared/math/vector-length.js';
import { gs } from '../ui/graphics-settings.js';
import { filmLooks, photoLook } from '../camera/film-look.js';
import { clamp } from '../../shared/math/scalar.js';
import { queryElement } from '../boot/page-context.js';

const photoAspectRatios = [
  ['Экран', 0],
  ['16:9', 16 / 9],
  ['9:16', 9 / 16],
  ['1:1', 1],
  ['4:5', 0.8],
];

const photoPanelTabs = ['Камера', 'Свет', 'Плёнка', 'Кадр'];

/** фоторежим: панель настроек, движение камеры, резкость, снимок */
export function createPhotoMode(game) {
  const photoState = {
    on: false,
    ice: false,
    asp: 0,
    big: false,
  };
  const settings = {
    fov: 50,
    foc: 0.5,
    ap: 0,
    roll: 0,
    sun: -1,
  };
  let savedView;
  let activeTab = 0;
  let filmIndex = 0;
  let isGridShown = false;
  let startPosition;
  const panel = queryElement('#ph');
  const frameOverlay = queryElement('#pf');
  let drag = null;
  const pointers = new Map();
  let pinchDistance = 0;
  const sliderToFocusDistance = (slider) => Math.pow(10, -0.1 + slider * 3.1);
  const focusDistanceToSlider = (distance) => clamp((Math.log10(distance) + 0.1) / 3.1, 0, 1);
  const formatDistance = (distance) => (distance < 10 ? distance.toFixed(1) + ' м' : distance < 900 ? Math.round(distance) + ' м' : 'даль');
  const formatHour = (hour) => {
    const minutes = Math.round(hour * 12) * 5;
    return String((minutes / 60) | 0).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
  };
  const sliderSpecs = {
    fov: ['Угол', 12, 100, 1, (degrees) => Math.round(degrees) + '°'],
    ap: ['Размытие', 0, 1, 0.02, (amount) => (amount ? Math.round(amount * 100) + ' %' : 'нет')],
    foc: ['Резкость', 0, 1, 0.004, (slider) => formatDistance(sliderToFocusDistance(slider))],
    roll: ['Наклон', -45, 45, 0.5, (degrees) => (degrees > 0 ? '+' : '') + degrees + '°'],
    sun: ['Час', 0, 24, 0.05, (hour) => formatHour(hour)],
  };
  function applyLens() {
    photoLook.fov = settings.fov;
    photoLook.ap = settings.ap;
    photoLook.focus = sliderToFocusDistance(settings.foc);
    photoLook.roll = (-settings.roll * Math.PI) / 180;
    const film = filmLooks[filmIndex];
    photoLook.g = film[1];
    photoLook.l = film[2];
    photoLook.k = film[3];
  }
  const makeSlider = (key) => {
    const [caption, min, max, step, format] = sliderSpecs[key];
    const row = document.createElement('label');
    const output = document.createElement('output');
    const input = document.createElement('input');
    input.type = 'range';
    input.min = min;
    input.max = max;
    input.step = step;
    input.value = settings[key] < 0 && key == 'sun' ? game.hour() : settings[key];
    output.textContent = format(+input.value);
    input.dataset.k = key;
    input.oninput = () => {
      settings[key] = +input.value;
      if (key == 'roll' && Math.abs(settings.roll) < 1.5) {
        settings.roll = 0;
      }
      if (key == 'foc' && !settings.ap) {
        settings.ap = 0.5;
        const apertureInput = panel.querySelector('[data-k=ap]');
        if (apertureInput) {
          apertureInput.value = 0.5;
          apertureInput.nextSibling.textContent = sliderSpecs.ap[4](0.5);
        }
      }
      output.textContent = format(settings[key]);
      if (key == 'sun') {
        game.sun(settings.sun);
      }
      applyLens();
    };
    input.ondblclick = () => {
      if (key == 'roll') {
        input.value = 0;
        input.oninput();
      }
    };
    row.append(caption, input, output);
    return row;
  };
  const makeButton = (caption, isActive, onPress) => {
    const button = document.createElement('button');
    button.textContent = caption;
    button.classList.toggle('on', !!isActive);
    button.onclick = () => {
      onPress();
      button.blur();
      renderPanel();
    };
    return button;
  };
  function renderPanel() {
    const panelBody = queryElement('#pr');
    panelBody.innerHTML = '';
    panelBody.className = 't' + activeTab;
    if (activeTab == 0) {
      panelBody.append(makeSlider('fov'), makeSlider('ap'), makeSlider('foc'), makeSlider('roll'));
    }
    if (activeTab == 1) {
      panelBody.append(makeSlider('sun'));
      for (const [weatherId, weatherTitle] of game.WXL) {
        panelBody.append(makeButton(weatherTitle, game.wx() == weatherId, () => game.weather(weatherId)));
      }
      panelBody.append(
        makeButton('Замереть', photoState.ice, () => {
          photoState.ice = !photoState.ice;
          photoState.t0 = game.time();
        }),
      );
    }
    if (activeTab == 2) {
      filmLooks.forEach((film, i) =>
        panelBody.append(
          makeButton(film[0], i == filmIndex, () => {
            filmIndex = i;
            applyLens();
          }),
        ),
      );
    }
    if (activeTab == 3) {
      photoAspectRatios.forEach((ratio, i) =>
        panelBody.append(
          makeButton(ratio[0], i == photoState.asp, () => {
            photoState.asp = i;
            layoutFrame();
          }),
        ),
      );
      panelBody.append(
        makeButton('Сетка', isGridShown, () => {
          isGridShown = !isGridShown;
          frameOverlay.classList.toggle('grd', isGridShown);
        }),
        makeButton('В 4К', photoState.big, () => (photoState.big = !photoState.big)),
      );
    }
    panel.querySelectorAll('#pt button').forEach((tabButton, i) => tabButton.classList.toggle('on', i == activeTab));
  }
  function layoutFrame() {
    const ratio = photoAspectRatios[photoState.asp][1];
    const viewWidth = queryElement('#c').clientWidth || innerWidth;
    const viewHeight = queryElement('#c').clientHeight || innerHeight;
    let frameWidth = viewWidth;
    let frameHeight = viewHeight;
    if (ratio) {
      if (ratio > viewWidth / viewHeight) {
        frameHeight = viewWidth / ratio;
      } else {
        frameWidth = viewHeight * ratio;
      }
    }
    photoState.box = ratio ? [frameWidth, frameHeight] : null;
    game.frame(photoState.box);
    frameOverlay.style.cssText = `width:${frameWidth}px;height:${frameHeight}px;left:${(viewWidth - frameWidth) / 2}px;top:${(viewHeight - frameHeight) / 2}px`;
    photoLook.cut = 1;
  }
  photoState.resize = () => photoState.on && layoutFrame();
  photoState.open = () => {
    if (!photoState.on) {
      savedView = game.enter();
      photoState.on = true;
      photoState.ice = false;
      startPosition = [game.pl.x, game.pl.y, game.pl.ry];
      settings.fov = Math.round(game.fov());
      settings.ap = settings.roll = 0;
      settings.sun = -1;
      {
        const cameraPoint = savedView.p || startPosition;
        const distance = savedView.p ? vectorLength(game.pl.x - cameraPoint.x, game.pl.y - cameraPoint.y, game.pl.ry - cameraPoint.y3) : 0;
        settings.foc = focusDistanceToSlider(distance > 1 && distance < 40 ? distance : 18);
      }
      filmIndex = gs.film;
      document.body.classList.add('pho');
      panel.classList.add('on');
      frameOverlay.classList.add('on');
      applyLens();
      layoutFrame();
      renderPanel();
      game.toast(
        matchMedia('(pointer:coarse)').matches
          ? 'Нажми на предмет — резкость на нём. Два пальца — ближе, дальше и вбок'
          : 'WASD — отойти, Space и C — выше и ниже, колесо — угол, нажми на предмет — резкость на нём',
        5200,
      );
    }
  };
  photoState.close = () => {
    if (photoState.on) {
      photoState.on = false;
      photoState.ice = false;
      photoState.asp = 0;
      photoState.big = false;
      pointers.clear();
      drag = null;
      document.body.classList.remove('pho', 'phoh');
      panel.classList.remove('on');
      frameOverlay.classList.remove('on');
      Object.assign(photoLook, {
        ap: 0,
        fov: 0,
        roll: 0,
        cut: 1,
        g: filmLooks[gs.film][1],
        l: filmLooks[gs.film][2],
        k: filmLooks[gs.film][3],
      });
      game.frame(null);
      game.leave(savedView, settings.sun >= 0);
    }
  };
  const moveCamera = (forward, sideways, upward, stepLength) => {
    const player = game.pl;
    if (!game.free()) {
      return;
    }
    const cosYaw = Math.cos(player.yaw);
    const sinYaw = Math.sin(player.yaw);
    let x = player.x + (sinYaw * forward + cosYaw * sideways) * stepLength;
    let y = player.y + (cosYaw * forward - sinYaw * sideways) * stepLength;
    let z = player.ry + upward * stepLength + forward * stepLength * Math.sin(player.pitch);
    const dx = x - startPosition[0];
    const dy = y - startPosition[1];
    const distance = vectorLength(dx, dy);
    if (distance > 30) {
      x = startPosition[0] + (dx / distance) * 30;
      y = startPosition[1] + (dy / distance) * 30;
    }
    z = clamp(z, game.low(x, y), startPosition[2] + 25);
    if (game.hit(x, y, z)) {
      if (!game.hit(x, player.y, z)) {
        y = player.y;
      } else if (!game.hit(player.x, y, z)) {
        x = player.x;
      } else {
        return;
      }
    }
    player.x = x;
    player.y = y;
    player.y3 = player.ry = z;
  };
  photoState.step = (dt) => {
    const keys = game.keys();
    const stepLength = (keys.ShiftLeft || keys.ShiftRight ? 7 : 2.4) * dt;
    const forward = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const sideways = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const upward = (keys.Space ? 1 : 0) - (keys.KeyC || keys.ControlLeft ? 1 : 0);
    const rollInput = (keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0);
    if (forward || sideways || upward) {
      moveCamera(forward, sideways, upward, stepLength);
    }
    if (rollInput) {
      settings.roll = clamp(settings.roll + rollInput * dt * 25, -45, 45);
      applyLens();
      const rollSlider = panel.querySelector('[data-k=roll]');
      if (rollSlider) {
        rollSlider.value = settings.roll;
        rollSlider.nextSibling.textContent = sliderSpecs.roll[4](Math.round(settings.roll));
      }
    }
  };
  const setSetting = (key, amount) => {
    settings[key] = amount;
    applyLens();
    const input = panel.querySelector(`[data-k=${key}]`);
    if (input) {
      input.value = amount;
      input.nextSibling.textContent = sliderSpecs[key][4](+input.value);
    }
  };
  photoState.down = (pointerEvent) => {
    pointers.set(pointerEvent.pointerId, [pointerEvent.clientX, pointerEvent.clientY]);
    if (pointers.size == 2) {
      const [first, second] = [...pointers.values()];
      pinchDistance = vectorLength(first[0] - second[0], first[1] - second[1]);
      drag = null;
    } else {
      drag = [pointerEvent.clientX, pointerEvent.clientY, 0];
    }
  };
  photoState.move = (pointerEvent) => {
    const previous = pointers.get(pointerEvent.pointerId);
    if (!previous || game.shot()) {
      return;
    }
    const dx = pointerEvent.clientX - previous[0];
    const dy = pointerEvent.clientY - previous[1];
    pointers.set(pointerEvent.pointerId, [pointerEvent.clientX, pointerEvent.clientY]);
    const radiansPerPixel = ((settings.fov / innerHeight) * Math.PI) / 180;
    if (pointers.size == 2) {
      const [first, second] = [...pointers.values()];
      const spread = vectorLength(first[0] - second[0], first[1] - second[1]);
      setSetting('fov', clamp((settings.fov * pinchDistance) / (spread || 1), 12, 100));
      pinchDistance = spread;
      moveCamera(0, -dx * 0.5, dy * 0.5, 0.02);
      return;
    }
    if (drag && ((drag[2] += Math.abs(dx) + Math.abs(dy)), drag[2] > 5)) {
      const cosRoll = Math.cos(photoLook.roll);
      const sinRoll = Math.sin(photoLook.roll);
      game.pl.yaw -= (dx * cosRoll + dy * sinRoll) * radiansPerPixel;
      game.pl.pitch = clamp(game.pl.pitch + (dy * cosRoll - dx * sinRoll) * radiansPerPixel, -1.5, 1.5);
    }
  };
  photoState.up = (pointerEvent) => {
    if (pointers.delete(pointerEvent.pointerId)) {
      if (drag && drag[2] <= 5 && pointerEvent.type == 'pointerup') {
        const canvas = queryElement('#c');
        const frameSize = photoState.box || [canvas.clientWidth, canvas.clientHeight];
        const screenX = ((pointerEvent.clientX - canvas.clientWidth / 2) / frameSize[0]) * 2;
        const screenY = (-(pointerEvent.clientY - canvas.clientHeight / 2) / frameSize[1]) * 2;
        if (Math.abs(screenX) <= 1 && Math.abs(screenY) <= 1) {
          const tanHalfFov = Math.tan((settings.fov * Math.PI) / 360);
          const hitDistance = game.ray((screenX * tanHalfFov * frameSize[0]) / frameSize[1], screenY * tanHalfFov);
          if (!settings.ap) {
            setSetting('ap', 0.5);
          }
          setSetting('foc', focusDistanceToSlider(hitDistance));
          const focusMarker = queryElement('#pq');
          focusMarker.style.left = pointerEvent.clientX + 'px';
          focusMarker.style.top = pointerEvent.clientY + 'px';
          focusMarker.classList.remove('on');
          focusMarker.offsetWidth;
          focusMarker.classList.add('on');
        }
      }
      drag = null;
    }
  };
  photoState.wheel = (wheelEvent) => game.shot() || setSetting('fov', clamp(settings.fov * Math.exp(wheelEvent.deltaY * 0.0008), 12, 100));
  photoState.key = (code) => {
    if (code == 'Escape' || code == 'KeyP') {
      photoState.close();
    } else if (code == 'Enter') {
      photoState.shoot();
    } else if (code == 'KeyH') {
      document.body.classList.toggle('phoh');
    } else if (code == 'KeyG') {
      isGridShown = !isGridShown;
      frameOverlay.classList.toggle('grd', isGridShown);
      renderPanel();
    } else if (/^Digit[1-4]$/.test(code)) {
      activeTab = code[5] - 1;
      renderPanel();
    }
  };
  photoState.shoot = () => {
    const ratio = photoAspectRatios[photoState.asp][1] || innerWidth / innerHeight;
    const longSide = photoState.big ? 3840 : 0;
    game.shoot(longSide ? (ratio >= 1 ? [longSide, Math.round(longSide / ratio)] : [Math.round(longSide * ratio), longSide]) : null);
    const flash = queryElement('#pq2');
    flash.classList.remove('on');
    flash.offsetWidth;
    flash.classList.add('on');
  };
  photoPanelTabs.forEach((tabTitle, tabIndex) => {
    const tabButton = document.createElement('button');
    tabButton.textContent = tabTitle;
    tabButton.onclick = () => {
      activeTab = tabIndex;
      renderPanel();
      tabButton.blur();
    };
    queryElement('#pt').append(tabButton);
  });
  queryElement('#ps').onclick = (clickEvent) => {
    clickEvent.currentTarget.blur();
    photoState.shoot();
  };
  queryElement('#px').onclick = () => photoState.close();
  photoState.S = settings;
  photoState.set = setSetting;
  return photoState;
}
