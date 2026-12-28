(() => {
  const LIMIT = 120;
  const KEEP = 45;
  const SHRINK = 1;
  const GRAVITY = 9.8;
  const SIDES = 8;
  const QUIET = 0.5;

  const KINDS = {
    pistol: { radius: 0.0055, length: 0.021, plastic: 0 },
    rifle: { radius: 0.0055, length: 0.045, plastic: 0 },
    shotgun: { radius: 0.0105, length: 0.066, plastic: 1 },
  };

  const vertex = `
in vec3 position,normal;in float base;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP,vN;flat out vec2 vK;
void main(){float s=sin(iB.x),c=cos(iB.x);mat3 tumble=mat3(1,0,0,0,c,s,0,-s,c);s=sin(iA.w);c=cos(iA.w);mat3 turn=mat3(c,0,-s,0,1,0,s,0,c);
 vP=iA.xyz+turn*tumble*(position*vec3(iB.y,iB.y,iB.z));vN=turn*tumble*normal;vK=vec2(base,iB.w);gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}`;

  const fragment = `
in vec3 vP,vN;flat in vec2 vK;out vec4 O;
void main(){vec3 N=normalize(vN),V=normalize(uCam-vP);float metal=max(vK.x,1.-vK.y);
 vec3 tint=mix(vec3(.42,.02,.015),vec3(.36,.2,.05),metal);
 vec3 c=lit(tint,N,vP,1.,1.)+env(reflect(-V,N))*mix(vec3(.05),vec3(.5,.31,.09),metal);
 O=vec4(fog(c,vP),1.);}`;

  const buildCase = () => {
    const [position, normal, base] = [[], [], []];
    const add = (points, normals, brass) => {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        position.push(...points[i]);
        normal.push(...normals[i]);
        base.push(brass);
      }
    };
    const rim = Array.from({ length: SIDES + 1 }, (_, i) => [Math.cos((i / SIDES) * Math.PI * 2), Math.sin((i / SIDES) * Math.PI * 2)]);
    for (let i = 0; i < SIDES; i++) {
      const [[ax, ay], [bx, by]] = [rim[i], rim[i + 1]];
      for (const [from, to, brass] of [[-0.5, 0.2, 0], [0.2, 0.5, 1]])
        add([[ax, ay, from], [bx, by, from], [bx, by, to], [ax, ay, to]], [[ax, ay, 0], [bx, by, 0], [bx, by, 0], [ax, ay, 0]], brass);
      for (const [z, brass] of [[-0.5, 0], [0.5, 1]])
        add([[0, 0, z], [ax, ay, z], [bx, by, z], [0, 0, z]], Array(4).fill([0, 0, Math.sign(z)]), brass);
    }
    return { position, normal, base };
  };

  window.__createShells = (game, { onLand }) => {
    const items = [];
    let layer = null;

    const createLayer = ({ add, Geometry, Attribute, InstancedAttribute }) => {
      const geometry = new Geometry();
      for (const [name, data] of Object.entries(buildCase()))
        geometry.setAttribute(name, new Attribute(new Float32Array(data), name === 'base' ? 1 : 3));
      for (const name of ['iA', 'iB']) geometry.setAttribute(name, new InstancedAttribute(new Float32Array(LIMIT * 4), 4));
      geometry.instanceCount = 0;
      return add(geometry, vertex, fragment, {}, '', { side: 2, noShadow: true, refl: false });
    };

    const settle = (item) => Object.assign(item, { still: true, tumble: Math.round(item.tumble / Math.PI) * Math.PI });

    const land = (item, floor) => {
      const [x, , z] = item.at;
      const impact = -item.speed[1];
      item.at[1] = floor;
      if (game.water(x, -z) && floor < 0) {
        item.age = Infinity;
        return;
      }
      if (item.bounces === 0) onLand(item.name, (0.75 + Math.random() * 0.35) / (1 + Math.hypot(x - game.pl.x, -z - game.pl.y) / 6));
      item.bounces++;
      if (impact < QUIET) {
        settle(item);
        return;
      }
      item.speed = [item.speed[0] * 0.55 + (Math.random() - 0.5) * 0.5, impact * (0.28 + Math.random() * 0.16), item.speed[2] * 0.55 + (Math.random() - 0.5) * 0.5];
      item.spin *= -0.6;
      item.turn = (Math.random() - 0.5) * 14;
    };

    const move = (item, dt) => {
      item.age += dt;
      if (item.still) return;
      const { radius } = KINDS[item.name];
      item.speed[1] -= GRAVITY * dt;
      item.at = item.at.map((value, i) => value + item.speed[i] * dt);
      item.tumble += item.spin * dt;
      item.yaw += item.turn * dt;
      const [x, y, z] = item.at;
      const floor = (game.ground(x, -z, y + 1) ?? game.wl) + radius;
      if (y <= floor && item.speed[1] < 0) land(item, floor);
    };

    window.__drawShells = (kit) => {
      layer ??= createLayer(kit);
      const { iA, iB } = layer.geometry.attributes;
      items.forEach(({ name, at, yaw, tumble, age }, i) => {
        const { radius, length, plastic } = KINDS[name];
        const size = Math.min(1, Math.max(0, (KEEP + SHRINK - age) / SHRINK));
        iA.array.set([...at, yaw], i * 4);
        iB.array.set([tumble, radius * size, length * size, plastic], i * 4);
      });
      iA.needsUpdate = iB.needsUpdate = true;
      layer.geometry.instanceCount = items.length;
      layer.userData.on = items.length > 0;
    };

    return {
      items,
      add(name, { at, speed, yaw }) {
        items.push({ name, at, speed, yaw: -yaw, tumble: 0, spin: (Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 16), turn: (Math.random() - 0.5) * 16, age: 0, bounces: 0, still: false });
        if (items.length > LIMIT) items.shift();
      },
      step(dt) {
        for (let i = items.length - 1; i >= 0; i--) {
          move(items[i], dt);
          if (items[i].age > KEEP + SHRINK) items.splice(i, 1);
        }
      },
    };
  };
})();
