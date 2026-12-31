import { project } from '../shared/project.ts';
import { everyFrame } from '../shared/frame.ts';
import { clamp } from '../shared/math.ts';
import { crew } from '../engine/page/driving/cabin.ts';
import { CAR_SHELL, cannon, exposure, RANGE } from './cannon.ts';
import { effects } from './effects.ts';
import { jetLayer } from './model.ts';
import type { JetPose } from './model.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Net } from '../net/index.ts';
import type { ServerMessage } from '../net/protocol.ts';
import type { Gun } from '../weapon/index.ts';
import type { Health } from '../player/health.ts';
import type { DrawKit } from '../world/instances.ts';
import type { Camera } from 'three';

const { sin, cos, hypot, max, min, exp, round } = Math;
const direction = (yaw: number, pitch: number) => [sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch)];

export function startJet(game: Game, gun: Gun, health: Health, network: () => Net | null | undefined) {
  const p = game.player;
  const draw = jetLayer(),
    sound = effects(game, gun),
    barrel = cannon();
  let bank = 0,
    speed = 0,
    boost = false,
    held = false,
    cockpit = false,
    shake = 0,
    respawn = 0;
  const localPose = (): JetPose => ({ x: p.x, y: p.y, height: p.eyeHeight, yaw: p.yaw, pitch: p.pitch, bank, boost });
  const remotePose = (a: ReturnType<Net['around']>[number]): JetPose => ({
    x: a.x,
    y: a.y,
    height: a.height + 1.72,
    pitch: a.pitch,
    yaw: a.yaw,
    bank: clamp(a.spin * 1.6, -1.2, 1.2),
    boost: hypot(a.vx, a.vy) > 100,
  });
  const remotePlanes = () => (network()?.around() ?? []).filter((a) => a.mode === 'jet' && a.health).map(remotePose);
  const active = () => game.mode === 'fly' && !!p.jet;
  const blocked = () => document.body.matches('.menu,.dead,.out,.br-card');
  const panel = document.createElement('div');
  panel.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:2;color:#acffd2;text-shadow:0 1px 3px #001c17;font:600 13px/1.4 system-ui;font-variant-numeric:tabular-nums;text-align:center';
  panel.innerHTML =
    '<div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:24px">─ ⊙ ─</div><div style="position:absolute;bottom:4%;right:3%;padding:10px 18px;background:#031b21aa;border-radius:12px;max-width:calc(97% - 360px);width:max-content;white-space:normal"><b></b><div style="margin:7px 0;height:3px;background:#ffffff35"><div style="height:100%;background:currentColor"></div></div>W/S тяга · A/D крен · Shift форсаж · ЛКМ огонь · I вид · Z катапульта</div>';
  const horizon = document.createElement('div');
  horizon.style.cssText =
    'position:absolute;left:50%;top:50%;width:290px;height:2px;background:linear-gradient(to right,currentColor 35%,transparent 35% 65%,currentColor 65%);opacity:.72';
  panel.prepend(horizon);
  const reticle = horizon.nextElementSibling as HTMLElement;
  let aimDistance = RANGE;
  const readout = panel.querySelector('b')!;
  const heat = readout.nextElementSibling!.firstElementChild as HTMLElement;
  panel.hidden = true;
  document.body.append(panel);

  function leave() {
    p.jet = held = false;
    panel.hidden = true;
    respawn = performance.now() + 8000;
  }
  function eject() {
    leave();
    game.glideFrom({ x: p.x, y: p.y, height: p.eyeHeight - 1.72, yaw: p.yaw, speed: 22, isOpen: true });
  }
  addEventListener(
    'keydown',
    (e) => {
      if (
        e.repeat ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        blocked() ||
        (e.target as Element).closest?.('input,textarea,[contenteditable]')
      )
        return;
      if (e.code === 'KeyI' && active()) {
        e.stopImmediatePropagation();
        cockpit = !cockpit;
      }
      if (e.code !== 'KeyZ') return;
      if (active()) return eject();
      if (!['walk', 'roof', 'fly'].includes(game.mode) || p.swim || !document.body.matches('.play')) return;
      if (performance.now() < respawn) return game.say('Самолёт ещё не готов');
      p.jet = true;
      game.setMode('fly');
      if (game.mode !== 'fly') {
        p.jet = false;
        return;
      }
      p.eyeHeight = p.cameraHeight = max(125, p.eyeHeight, game.roofWalker.surfaceHeight(p.x, p.y, 1) + 85);
      p.pitch = -0.12;
      speed = 65;
      bank = 0;
      cockpit = boost = held = false;
    },
    true,
  );
  addEventListener(
    'pointerdown',
    (e) => {
      if (active() && !blocked() && e.button === 0 && (e.target as Element).matches?.('canvas')) held = true;
    },
    true,
  );
  for (const event of ['pointerup', 'pointercancel', 'blur']) addEventListener(event, () => (held = false));

  const shoot = () => {
    const from = [p.x, p.eyeHeight, -p.y];
    const dir = direction(p.yaw, p.pitch);
    const hit = gun.world.trace(from, dir, RANGE);
    aimDistance = hit.distance;
    const at = hit.point.map((v, i) => v - dir[i] * 0.35);
    sound.blast(from, at, !!hit.surface);
    const [x, height, z] = at;
    const rays = [{ x, y: -z, height, target: 0, officer: 0 }];
    const net = network();
    if (hit.surface) {
      gun.people.panic(at);
      for (const target of gun.people.nearby(at)) {
        const center = [target.x, target.bottom + target.height * 0.5, target.z];
        const damage = exposure(gun.world, at, center);
        if (!damage || gun.people.tough.get(target.man)?.(damage)) continue;
        const away = center.map((v, i) => v - at[i]);
        const length = hypot(...away) || 1;
        gun.people.hit(
          target,
          away.map((v) => v / length),
          5,
        );
      }
      for (const peer of net?.around() ?? []) {
        if (!peer.health || rays.length >= 33 || !['walk', 'jet', 'car', 'glide', 'fall'].includes(peer.mode)) continue;
        const isInCar = peer.mode === 'car' || crew.rows.some(({ id }) => id === peer.id);
        if (exposure(gun.world, at, [peer.x, peer.height + 0.9, -peer.y], isInCar ? CAR_SHELL : undefined))
          rays.push({ x, y: -z, height, target: peer.id, officer: 0 });
      }
    }
    net?.blast(rays, !hit.surface);
  };

  let last = performance.now();
  everyFrame((now) => {
    const dt = min(0.1, (now - last) / 1000);
    last = now;
    if (active() && document.body.matches('.dead,.out')) {
      leave();
      game.setMode('walk');
    }
    if (p.jet && game.mode !== 'fly') leave();
    const own = active();
    const planes = remotePlanes();
    if (own) planes.unshift(localPose());
    shake = sound.step(planes, own, dt);
    panel.hidden = !own || blocked();
    if (panel.hidden) {
      held = false;
      return;
    }
    horizon.hidden = !cockpit;
    horizon.style.transform =
      'translate(-50%,-50%) rotate(' + -bank * 0.42 + 'rad) translateY(' + clamp(p.pitch * 260, -180, 180) + 'px)';
    const t = now / 1000;
    if (!held && !game.keys.Space) aimDistance = RANGE;
    const dir = direction(p.yaw, p.pitch);
    const aim = project(game.camera, [p.x + dir[0] * aimDistance, p.eyeHeight + dir[1] * aimDistance, -p.y + dir[2] * aimDistance]);
    if (aim) {
      reticle.style.left = 100 * aim[0] + '%';
      reticle.style.top = 100 * aim[1] + '%';
    }
    reticle.style.color = barrel.locked(t) ? '#ff6343' : '#acffd2';
    readout.textContent =
      'F-16   ' +
      round(speed * 3.6) +
      ' км/ч    ' +
      round(p.eyeHeight) +
      ' м    ' +
      (barrel.locked(t) ? 'ПЕРЕГРЕВ' : boost ? 'ФОРСАЖ' : 'ОФ-10');
    heat.style.width = 100 * barrel.heat(t) + '%';
    heat.style.color = barrel.locked(t) ? '#ff6343' : '#ffc468';
  });

  return {
    fly(dt: number, throttle: number, turn: number, fast: boolean) {
      if (!active()) return false;
      if (blocked() || !dt) return true;
      boost = fast;
      bank += (clamp(turn, -1, 1) * 1.18 - bank) * (1 - exp(-5 * dt));
      p.yaw += bank * 0.72 * dt;
      speed += ((boost ? 145 : throttle > 0 ? 95 : throttle < 0 ? 35 : 65) - speed) * (1 - exp(-1.5 * dt));
      const dir = direction(p.yaw, p.pitch);
      const steps = max(1, Math.ceil((speed * dt) / 2));
      for (let i = 0; i < steps; i++) {
        const d = (speed * dt) / steps;
        p.x += dir[0] * d;
        p.y -= dir[2] * d;
        p.eyeHeight = min(1800, p.eyeHeight + dir[1] * d);
        p.cameraHeight = p.eyeHeight;
        const floor = max(game.waterLevel, game.ground(p.x, p.y, p.eyeHeight) ?? 0, game.roofWalker.surfaceHeight(p.x, p.y, 1));
        if (p.eyeHeight < floor + 1.4) {
          const at = [p.x, p.eyeHeight, -p.y];
          sound.blast(at, at, true);
          health.hurt(100, 'Крушение');
          leave();
          game.setMode('walk');
          return true;
        }
      }
      if ((held || game.keys.Space) && barrel.fire(performance.now() / 1000)) shoot();
      return true;
    },
    camera(camera: Camera) {
      if (active()) {
        camera.rotateZ(-bank * 0.42);
        if (!cockpit) {
          camera.translateZ(26);
          camera.translateY(6.5);
          camera.rotateX(-0.065);
        } else camera.translateZ(-8.5);
      }
      if (shake > 0.0001) camera.rotateX(shake * sin(performance.now() * 0.08));
    },
    draw(kit: DrawKit) {
      // Камера уже в новом кадре физики, удалённые игроки интерполируются отдельно.
      const poses = remotePlanes();
      if (active() && !cockpit) poses.unshift(localPose());
      draw(kit, poses);
      sound.draw(kit);
    },
    receive(message: ServerMessage) {
      if (message.type !== 'fired' || message.weapon !== 'empty' || !message.rays.length) return;
      const peer = network()?.peers.place(message.id);
      if (!peer) return;
      const hit = message.rays[0];
      sound.blast([peer.x, peer.height + 1.72, -peer.y], [hit.x, hit.height, -hit.y], !message.quiet);
    },
  };
}
