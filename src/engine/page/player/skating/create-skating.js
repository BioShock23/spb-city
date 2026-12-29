import { photoLook } from '../../camera/film-look.js';
import { createBladeTrails } from './blade-trails.js';
import { buildSkaterGeometry } from './build-skater-geometry.js';
import { createCompanions } from './companions.js';
import { createDemoSkating } from './demo-skating.js';
import { createIceSpots } from './ice-spots.js';
import { createIceSpray } from './ice-spray.js';
import { createPaddleStep } from './paddle-step.js';
import { createPaddler } from './paddler.js';
import { createSkateStep } from './skate-step.js';
import { createSkaterAnimation } from './skater-animation.js';
import { createBoneSetter, createSkater } from './skater-model.js';
import { createSkaterShadows } from './skater-shadows.js';
import { createSkatingCamera } from './skating-camera.js';
import { createSkatingSound } from './skating-sound.js';

export { skaterVertex } from './skater-model.js';

const HERO_COLORS = [
  [1, 0, 0.17],
  [1, 0.86, 0.05],
  [0.035, 0.04, 0.06],
];

const createRideState = () => ({
  velocityX: 0,
  velocityY: 0,
  jumpHeight: 0,
  jumpSpeed: 0,
  spinSpeed: 0,
  spinAngle: 0,
  // пусто, land или fall
  landingState: '',
  landingTimer: 0,
  time: 0,
  lastYaw: 0,
  lookIdle: 9,
  isDemo: false,
  nextWarningAt: 0,
  wasJumpPressed: 0,
  jumpStreak: 0,
  distanceTravelled: 0,
  cameraRoll: 0,
});

/** катание на коньках и сапборде с компаньонами, следами, брызгами */
export function createSkating(host) {
  const { T: three, pl: player } = host;
  const ride = createRideState();
  const iceHeight = { value: 0 };
  // Порядок создания мешей и фигуристов не менять: каждый берёт числа из Math.random().
  const skaterGeometry = buildSkaterGeometry(three);
  const trails = createBladeTrails({ host, iceHeight });
  const spray = createIceSpray({ host, iceHeight });
  const shadows = createSkaterShadows({ host, iceHeight });
  const hero = createSkater({ host, skaterGeometry, colors: HERO_COLORS });
  const setBone = createBoneSetter(three);
  const animateSkater = createSkaterAnimation({ three, setBone });
  const paddler = createPaddler({ host, setBone });
  const sound = createSkatingSound(host);
  const spots = createIceSpots(host);
  const skating = {
    on: false,
    v: 0,
    h: 0,
    mesh: hero.m,
    jumps: 0,
    best: 0,
  };
  const camera = createSkatingCamera({ host, skating });
  const companions = createCompanions({ host, skaterGeometry, skating, ride, spots, animateSkater, updateTrails: trails.updateTrails });
  const showEffects = (isVisible) => {
    trails.mesh.visible = spray.points.visible = shadows.mesh.visible = isVisible;
  };
  const kit = { host, hero, skating, ride, iceHeight, trails, spray, sound, shadows, spots, companions, animateSkater };
  const stepOnSkates = createSkateStep(kit);
  const demo = createDemoSkating({ ...kit, showEffects });

  skating.start = (x, y, kind) => {
    skating.on = true;
    skating.kind = kind || '';
    player.x = x;
    player.y = y;
    skating.h = hero.h = spots.findClearHeading(x, y, player.yaw);
    player.yaw = ride.lastYaw = skating.h;
    player.pitch = -0.1;
    ride.velocityX = Math.sin(skating.h) * 2;
    ride.velocityY = Math.cos(skating.h) * 2;
    ride.jumpHeight = ride.jumpSpeed = ride.spinAngle = 0;
    hero.sp = 0;
    ride.landingState = '';
    ride.time = 0;
    ride.lookIdle = 9;
    camera.resetDistance();
    ride.jumpStreak = 0;
    ride.distanceTravelled = 0;
    if (skating.kind) {
      hero.wob = 0;
      hero.pt = hero.b = 0;
      hero.sd = 1;
      hero.push = 0;
      hero.ph = 0;
      ride.velocityX *= 0.3;
      ride.velocityY *= 0.3;
      return;
    }
    companions.create();
    companions.list.forEach((companion, i) => {
      companion.x = 1000000000;
      companion.home = i;
    });
  };
  skating.stop = () => {
    if (skating.on) {
      skating.on = false;
      hero.m.userData.on = false;
      if (paddler.rig) {
        paddler.rig.m.userData.on = false;
      }
      companions.hide();
      showEffects(false);
      photoLook.roll = 0;
      sound.setBladeSound(0, 2000);
    }
  };
  skating.sup = createPaddleStep({ host, hero, skating, ride, paddler, spots });
  skating.step = (delta, forward, turn, isSprinting, isJumpPressed) => {
    if (!skating.on || delta <= 0) {
      return;
    }
    if (skating.kind) {
      return skating.sup(delta, forward, turn, isSprinting);
    }
    stepOnSkates(delta, forward, turn, isSprinting, isJumpPressed);
  };
  skating.demo = demo.switchDemo;
  skating.tick = demo.tick;
  skating.cam = camera.placeCamera;
  skating.draw = (isVisible) => {
    hero.m.userData.on = isVisible;
    if (skating.kind) {
      if (!paddler.rig) {
        return;
      }
      paddler.rig.m.userData.on = isVisible;
      if (isVisible) {
        host.own(hero.x, hero.z + 0.9, -hero.y, 2, paddler.rig.K[0]);
      }
      return;
    }
    showEffects(isVisible);
    if (isVisible) {
      const root = hero.K[0];
      host.own(hero.x, hero.z + 0.95, -hero.y, 1.5, root);
    }
  };
  skating.spot = spots.findSkatingSpot;
  skating.info = () => ({
    m: ride.distanceTravelled,
    row: ride.jumpStreak,
    md: ride.landingState,
    air: hero.air,
    sp: hero.sp,
    z: ride.jumpHeight,
    np: companions.list ? companions.list.filter((companion) => companion.m.userData.on).length : 0,
  });
  return skating;
}
