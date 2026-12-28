(() => {
  const COUNT = 3;
  const NEAR = 14;
  const FAR = 42;
  const LOST = 95;
  const REACH = 1.3;
  const PLACE_PAUSE = 1.5;

  const vertex = `
in vec3 position,normal,color;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP,vN,vC;
void main(){float s=sin(iA.w),c=cos(iA.w);mat3 turn=mat3(c,0,-s,0,1,0,s,0,c);
 vP=iA.xyz+turn*position*iB.x;vN=turn*normal;vC=color;gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}`;

  const fragment = `
in vec3 vP,vN,vC;out vec4 O;
void main(){vec3 N=normalize(vN);float pulse=.5+.5*sin(uTime*3.);
 vec3 c=lit(vC,N,vP,1.,1.)+vC*(.05+.12*pulse);O=vec4(fog(c,vP),1.);}`;

  window.__createAmmo = (game, { mesh, onPickup }) => {
    const crates = [];
    let layer = null;
    let nextPlacing = 0;
    const now = () => game.G.uTime.value;

    const createLayer = ({ add, Geometry, Attribute, InstancedAttribute }) => {
      const geometry = new Geometry();
      ['position', 'normal', 'color'].forEach((name, part) =>
        geometry.setAttribute(name, new Attribute(Float32Array.from({ length: mesh.length / 3 }, (_, i) => mesh[Math.floor(i / 3) * 9 + part * 3 + (i % 3)]), 3)));
      for (const name of ['iA', 'iB']) geometry.setAttribute(name, new InstancedAttribute(new Float32Array(COUNT * 4), 4));
      geometry.instanceCount = 0;
      return add(geometry, vertex, fragment, {}, '', { side: 2, noShadow: true, refl: false });
    };

    const distance = (crate) => Math.hypot(crate.x - game.pl.x, crate.y - game.pl.y);

    const place = () => {
      const angle = Math.random() * Math.PI * 2;
      const away = NEAR + Math.random() * (FAR - NEAR);
      const spot = game.freeAt(game.pl.x + Math.cos(angle) * away, game.pl.y + Math.sin(angle) * away, 0.8);
      if (!spot) return;
      const [x, y] = spot;
      const crate = { x, y, height: game.ground(x, y, 3) ?? 0, yaw: Math.random() * Math.PI, since: now() };
      const crowded = crates.some((other) => Math.hypot(other.x - x, other.y - y) < 12);
      if (!crowded && distance(crate) > NEAR * 0.6 && distance(crate) < LOST) crates.push(crate);
    };

    window.__drawAmmo = (kit) => {
      layer ??= createLayer(kit);
      const { iA, iB } = layer.geometry.attributes;
      crates.forEach(({ x, y, height, yaw, since }, i) => {
        iA.array.set([x, height, -y, yaw], i * 4);
        iB.array.set([Math.min(1, Math.max(0.05, (now() - since) * 3)), 0, 0, 0], i * 4);
      });
      iA.needsUpdate = iB.needsUpdate = true;
      layer.geometry.instanceCount = crates.length;
      layer.userData.on = crates.length > 0;
    };

    return {
      crates,
      step(canPickUp) {
        if (game.mode !== 'walk') return;
        for (let i = crates.length - 1; i >= 0; i--) {
          const away = distance(crates[i]);
          if (away > LOST || (away < REACH && canPickUp() && onPickup())) crates.splice(i, 1);
        }
        if (crates.length >= COUNT || now() < nextPlacing) return;
        nextPlacing = now() + PLACE_PAUSE;
        place();
      },
      nearest: () => crates.reduce((best, crate) => (!best || distance(crate) < distance(best) ? crate : best), null),
      distance,
    };
  };
})();
