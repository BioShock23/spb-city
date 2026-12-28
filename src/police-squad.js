(() => {
  const SLOTS = 8;
  const SEE = 400;
  const FAR = 250;
  const NEVER = 0.001;
  const UNDERGROUND = -60;
  const NAVY = { top: '#1b2743', pants: '#141a2b', belt: '#0b0c0f', hat: 'police', hatc: '#1a2440', shoes: '#0c0d10', shoe: 'boot', vest: '#b6cc00', stripe: '#e4e8ec', gR: 1, solid: false };
  const LOOKS = [{ h: 1.82, fat: 0.35 }, { h: 1.72, skin: '#e0b592' }, { h: 1.77, hair: '#6a4a2a' }, { h: 1.69, f: 1, hair: '#7a5530' }, { h: 1.88 }];
  const BLACK = [0.016, 0.016, 0.019, 0.1];

  const bend = (value) => Math.max(0, value);

  const legs = (phase, pace) => {
    const run = Math.min(1, Math.max(0, (pace - 1.6) / 3));
    const swing = pace < 0.1 ? 0 : 20 + 20 * run;
    const [s, c] = [Math.sin(phase), Math.cos(phase)];
    const lift = pace < 0.1 ? 0 : 26 + 52 * run;
    return { lL: [swing * s + 6 * run, 3], lR: [-swing * s + 6 * run, 3], kL: 6 + lift * bend(c), kR: 6 + lift * bend(-c) };
  };

  const POSES = {
    walk({ phase, pace }) {
      const run = Math.min(1, Math.max(0, (pace - 1.6) / 3));
      const swing = pace < 0.1 ? 0 : (18 + 26 * run) * Math.sin(phase);
      return { ...legs(phase, pace), aL: [-swing, 7, 0], aR: [swing * 0.8 + 6 * run, 9, 0], eL: 14 + 66 * run, eR: 14 + 60 * run, tor: [9 * run, 0, 0], head: [-6 * run, 0, 0] };
    },
    aim({ phase, pace, pitch, kick }) {
      const stance = pace < 0.1 ? { lL: [14, 7], lR: [-12, 7], kL: 14, kR: 8 } : legs(phase, pace);
      const lift = 88 + pitch + kick * 9;
      return {
        ...stance, tor: [4, 0, 0], head: [-pitch * 0.6, 0, 0],
        aR: [lift, -17, 0], eR: 3, aL: [lift - 3, -30, 0], eL: 9,
      };
    },
  };

  const holdGun = (part) => {
    part.box(0, -0.115, 0.045, 0.03, 0.2, 0.034, BLACK);
    part.box(0, -0.012, 0.0, 0.028, 0.045, 0.11, BLACK);
  };

  window.__createSquad = (game) => {
    const place = {
      id: 'police-squad', t: '', x: 0, y: 0, yaw: 0, see: NEVER, hidden: 1, size: 300,
      build(scene) {
        const label = scene.tex(256, 64, (canvas, width) => {
          Object.assign(canvas, { fillStyle: '#10182e', font: '800 46px Arial', textAlign: 'center' });
          canvas.fillText('ПОЛИЦИЯ', width / 2, 48, width - 8);
        });
        for (let i = 0; i < SLOTS; i++) {
          const look = LOOKS[i % LOOKS.length];
          const man = scene.man({ ...NAVY, ...look, y: UNDERGROUND, x: i });
          scene.panel({ y: 1.27, z: -0.16 - (look.fat ? 0.03 : 0), a: 180, bone: { i: man.k0 + 1 } }, 0.26, 0.065, label);
          scene.mesh({ man, hold: 'R' }, holdGun);
        }
        return {};
      },
    };
    const entry = { d: place, on: false, S: null, t: -1, away: 0, seen: 0 };
    let base = 0;

    const scene = () => (entry.S && !entry.S.bad ? entry.S : null);
    const man = (slot) => scene()?.men[slot];
    const people = () => window.__weapon.people;

    const revive = (slot) => {
      const figure = man(slot);
      if (!figure) return;
      people().fallen.delete(figure);
      if (Object.hasOwn(figure, 'pose')) delete figure.pose;
    };

    return {
      SLOTS,
      man,
      call({ x, y }) {
        const { SCN } = game;
        if (!SCN) return false;
        if (!SCN.L.includes(entry)) SCN.L.push(entry);
        if (scene() && Math.hypot(x - place.x, y - place.y) > FAR) place.see = NEVER;
        else if (!scene()) {
          if (place.see === NEVER) {
            Object.assign(place, { x, y, see: SEE });
            entry.B = null;
            base = Math.max(0, game.ground(x, y, 0) ?? 0);
          }
        }
        return Boolean(scene()) && place.see === SEE;
      },
      dismiss: () => (place.see = NEVER),
      get figures() {
        return scene();
      },
      isDown: (slot) => people().fallen.has(man(slot)),
      revive,
      hide(slot) {
        revive(slot);
        man(slot)?.at(slot, 0, 0, UNDERGROUND).pose({});
      },
      show(slot, cop) {
        const [x, z] = scene().at(cop.x, cop.y);
        man(slot).at(x, z, (cop.yaw * 180) / Math.PI, cop.height - base).pose(POSES[cop.aiming ? 'aim' : 'walk'](cop));
      },
      muzzle(slot, { yaw }) {
        const hand = man(slot).hand('R');
        const [x, y] = scene().world(hand.x, hand.z);
        return [x + Math.sin(yaw) * 0.24, hand.y + base + 0.05, -y - Math.cos(yaw) * 0.24];
      },
    };
  };
})();
