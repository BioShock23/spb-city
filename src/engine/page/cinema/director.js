import { vectorLength } from '../../shared/math/vector-length.js';
import { photoLook } from '../camera/film-look.js';
import { createCinematicScore } from '../audio/cinematic-score.js';
import { TRAILER_SHOTS, cameraPoseAt, headingAndPitch } from './shots.js';
import { clamp, lerp } from '../../shared/math/scalar.js';

/** проигрывает ролик по планам: камера, музыка, титры, запись */
export function createTrailerDirector(host) {
  const cine = {
    on: false,
    i: -1,
    go: 0,
    k: 0,
    L: TRAILER_SHOTS,
    pose: cameraPoseAt,
  };
  let score = null;
  let endSeconds = 0;
  let shownStatus = '';
  let waitSeconds = 0;
  let shakeTime = 0;
  let savedState;
  let stallSeconds = 0;
  let isEnding = 0;
  let speedFactor = 1;
  let loadingHintStage = 0;
  let startFov = 54;
  const query = (selector) => document.querySelector(selector);
  const shotArea = (shot) => {
    const start = cameraPoseAt(shot, 0);
    const end = cameraPoseAt(shot, 1);
    return [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2, 2600, 720, 250];
  };
  const overlay = query('#cine');
  const title = query('#ct');
  const endCard = query('#ce');
  const showTitle = (text, isVisible) => {
    cine.tt = isVisible ? text : '';
    title.textContent = text;
    title.classList.toggle('on', isVisible);
  };
  const createCueRecorder = () => {
    const cues = [];
    const beatSeconds = 0.8333333333333334;
    const currentBeat = () => (host.rec.time() - 0.12) / beatSeconds;
    let act = 0;
    return {
      B: beatSeconds,
      ev: cues,
      beat: currentBeat,
      step() {},
      stop() {
        cues.push([currentBeat(), 'end']);
      },
      fin() {
        cues.push([currentBeat(), 'fin']);
      },
      th() {
        cues.push([currentBeat(), 'th']);
      },
      get act() {
        return act;
      },
      set act(nextAct) {
        cues.push([currentBeat(), (act = nextAct)]);
      },
    };
  };
  const totalSeconds = TRAILER_SHOTS.reduce((sum, shot) => sum + shot.b * 0.8333, 0) + 4.5;
  let cueRecorder = null;
  let holdSince = 0;
  let boomCount = 0;
  function applyShot(shot, t, delta = 0) {
    const pose = cameraPoseAt(shot, t);
    const player = host.pl;
    const [yawBefore] = headingAndPitch(cameraPoseAt(shot, t - 0.02));
    const [yawAfter] = headingAndPitch(cameraPoseAt(shot, t + 0.02));
    let [yaw, pitch] = headingAndPitch(pose);
    shakeTime += delta;
    const shakeAmount = (shot.sh || 1) * (shot.p && shot.p[0][2] < 8 ? 1 : 0.5) * 0.0022;
    yaw += shakeAmount * (Math.sin(shakeTime * 1.31) + 0.6 * Math.sin(shakeTime * 2.17 + 1) + 0.25 * Math.sin(shakeTime * 5.3));
    pitch += shakeAmount * (Math.sin(shakeTime * 1.07 + 2) + 0.6 * Math.sin(shakeTime * 2.53) + 0.25 * Math.sin(shakeTime * 4.7 + 1));
    player.x = pose[0];
    player.y = pose[1];
    player.y3 = player.ry = pose[2];
    player.yaw = yaw;
    player.pitch = pitch;
    let turn = yawAfter - yawBefore;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const shotSeconds = shot.b * 0.8333;
    photoLook.roll = clamp((-turn / 0.04 / shotSeconds) * 0.16, -0.09, 0.09) + shakeAmount * Math.sin(shakeTime * 0.83) * 0.8;
    const isPortrait = host.tall();
    const fov = lerp(shot.f[0], shot.f[1], t * t * (3 - 2 * t));
    photoLook.fov = isPortrait ? Math.min(78, fov * 1.42 + (shot.vf || 0)) : fov;
    photoLook.ap = shot.ap || 0;
    photoLook.mb = 0.8;
    photoLook.focus = Array.isArray(shot.fo)
      ? vectorLength(shot.fo[0] - pose[0], shot.fo[1] - pose[1], shot.fo[2] - pose[2])
      : shot.fo || 60;
  }
  function showShot(index) {
    const shot = TRAILER_SHOTS[index];
    const previous = TRAILER_SHOTS[index - 1];
    host.cross(shot.d || !previous ? 900 : 110);
    cine.i = index;
    cine.k = 0;
    stallSeconds = 0;
    speedFactor = 1;
    host.set(shot);
    applyShot(shot, 0);
    host.sky();
    photoLook.cut = 1;
    const next = TRAILER_SHOTS[index + 1];
    host.FOC(next ? [shotArea(next)] : []);
    if (index) {
      showTitle('', false);
    } else {
      showTitle('Петербург', true);
      if (score) {
        score.stop(0.2);
      }
      score = host.ac() && !(cine.want && host.rec.has()) ? createCinematicScore(host.ac(), host.out()) : null;
    }
    if (!index && cine.want) {
      cine.want = 0;
      document.body.classList.toggle('rtall', !!cine.tall && innerWidth > innerHeight);
      if (host.rec.start(cine.tall)) {
        if (host.rec.fix) {
          score = cueRecorder = createCueRecorder();
          holdSince = 0;
        }
      } else {
        host.say('Этот браузер не умеет записывать видео');
      }
    }
    if (host.rec.on && host.rec.fix) {
      host.rec.cut(shot.d || !previous ? 900 : 110);
    }
    boomCount = 0;
    if (score) {
      if (shot.fin) {
        score.fin();
      } else {
        score.act = index < 2 ? 0 : index < 4 ? 1 : index < 8 ? 2 : 3;
      }
    }
    loadingHintStage = 0;
  }
  cine.start = () => {
    if (cine.on) {
      return cine.stop();
    }
    savedState = host.enter();
    startFov = host.fov();
    cine.on = true;
    cine.i = -1;
    waitSeconds = 0;
    isEnding = 0;
    document.body.classList.add('cine');
    overlay.classList.add('on');
    endCard.classList.remove('on');
    showTitle('Настраиваю камеру', false);
    host.FOC([shotArea(TRAILER_SHOTS[0])]);
  };
  cine.stop = () => {
    if (cine.on) {
      host.rec.stop(cueRecorder && cueRecorder.ev);
      cueRecorder = null;
      document.body.classList.remove('rtall');
      query('#rc').textContent = shownStatus = '';
      cine.want = 0;
      cine.on = false;
      document.body.classList.remove('cine');
      overlay.classList.remove('on');
      endCard.classList.remove('on');
      showTitle('', false);
      if (score) {
        score.stop();
      }
      score = null;
      Object.assign(photoLook, {
        ap: 0,
        mb: 0,
        roll: 0,
        fov: 0,
        cut: 1,
      });
      host.leave(savedState, cine.i < 0);
    }
  };
  let lastStepAt = 0;
  cine.step = () => {
    const now = performance.now();
    const isOffline = host.rec.on && host.rec.fix;
    const delta = isOffline ? host.rec.d : Math.min(0.25, (now - lastStepAt) / 1000);
    lastStepAt = now;
    if (isOffline && !delta && !host.rec.hold) {
      return;
    }
    if (cine.i < 0) {
      waitSeconds += delta;
      if (waitSeconds > 0.5 && !loadingHintStage) {
        loadingHintStage = 1;
        title.classList.add('sm');
        showTitle('Настраиваю камеру', true);
      }
      if (waitSeconds > 3 && loadingHintStage == 1) {
        loadingHintStage = 2;
        showTitle('', false);
      }
      photoLook.fov = startFov * (1 - 0.2 * (1 - Math.exp(-waitSeconds / 6)));
      if (
        !(cine.want && !host.rec.pr) &&
        (host.ready(shotArea(TRAILER_SHOTS[0])) ||
          (waitSeconds > 2.5 && !cine.want && host.ready(shotArea(TRAILER_SHOTS[0]), 1)) ||
          waitSeconds > 14)
      ) {
        title.classList.remove('sm');
        showTitle('', false);
        showShot(0);
      }
      return;
    }
    const shot = TRAILER_SHOTS[cine.i];
    const shotSeconds = shot.b * 0.8333;
    const next = TRAILER_SHOTS[cine.i + 1];
    const isNextReady = !next || host.ready(shotArea(next));
    const remaining = (1 - cine.k) * shotSeconds;
    if (isOffline && shot.st && score && cine.k > [0.12, 0.5, 0.8, 9][boomCount]) {
      boomCount++;
      score.th();
    }
    const targetSpeed = !isOffline && !isNextReady && remaining < 2.2 ? Math.max(0.04, (remaining / 2.2) * 0.8) : 1;
    speedFactor += (targetSpeed - speedFactor) * Math.min(1, delta * 2);
    cine.k = Math.min(1, cine.k + (delta * speedFactor) / (shotSeconds + 0.8));
    applyShot(shot, cine.k, delta);
    if (shot.st) {
      host.storm(shot, cine.k, delta);
    }
    if (score) {
      score.step();
    }
    if (!cine.i && cine.k > 0.55) {
      showTitle('', false);
    }
    if (isOffline) {
      const shouldHold = next && cine.k >= shotSeconds / (shotSeconds + 0.8) - 0.002 && !isNextReady;
      holdSince = shouldHold ? holdSince || now : 0;
      host.rec.hold = shouldHold && now - holdSince < 25000;
    }
    if (next) {
      if (
        cine.k >= shotSeconds / (shotSeconds + 0.8) - 0.002 &&
        (isNextReady || (stallSeconds += delta) > 12 || (isOffline && !host.rec.hold))
      ) {
        const beat = score ? score.beat() : 0;
        if (!score || cine.k >= 0.999 || beat - Math.floor(beat) < (delta / score.B) * 1.6) {
          showShot(cine.i + 1);
        }
      }
    } else if (!isEnding && cine.k > 0.86) {
      isEnding = 1;
      if (host.rec.on) {
        cine.tt = 'Петербург';
      } else {
        endCard.classList.add('on');
        document.body.classList.add('cend');
      }
    }
    if (isEnding && cine.k >= 1) {
      if (score) {
        score.stop(4);
        score = null;
      }
      if (host.rec.on && (endSeconds += delta) > 3.4) {
        host.rec.stop(cueRecorder && cueRecorder.ev);
        cueRecorder = null;
        cine.tt = '';
        document.body.classList.remove('rtall');
        endCard.classList.add('on');
        document.body.classList.add('cend');
      }
    }
    if (host.rec.on) {
      const seconds = ((now - host.rec.t0) / 1000) | 0;
      const status = isOffline
        ? 'Собираю видео: ' + Math.min(99, ((host.rec.time() / totalSeconds) * 100) | 0) + ' %. Не переключай вкладку'
        : 'Идёт запись, ' + ((seconds / 60) | 0) + ':' + String(seconds % 60).padStart(2, '0') + '. Не переключай вкладку';
      if (status != shownStatus) {
        query('#rc').textContent = shownStatus = status;
      }
    } else if (shownStatus) {
      query('#rc').textContent = shownStatus = '';
    }
  };
  cine.again = () => {
    document.body.classList.remove('cend');
    endCard.classList.remove('on');
    isEnding = 0;
    photoLook.fov = 0;
    startFov = host.fov();
    cine.i = -1;
    waitSeconds = 0;
    loadingHintStage = 0;
    endSeconds = 0;
    query('#rc').textContent = shownStatus = '';
    if (score) {
      score.stop(0.8);
    }
    score = null;
    host.FOC([shotArea(TRAILER_SHOTS[0])]);
  };
  cine.film = (isTall) => {
    if (!host.rec.on) {
      cine.tall = isTall;
      cine.want = 1;
      endSeconds = 0;
      host.rec.prep(isTall);
      cine.again();
    }
  };
  cine.end = () => isEnding;
  cine.show = showShot;
  cine.put = applyShot;
  cine.foc = shotArea;
  return cine;
}
