import type { DrawProp, PropShape } from '../geometry/prop-shape.ts';

/** закрашивает выпуклый контур из пар: вправо и вперёд */
export type PaintShape = (points: number[][]) => void;

export type DrawArrow = (token: string, paint: PaintShape) => void;


// Local +x points to the driver's right and +y towards the top of the sign
// (ahead for road paint). The same shapes serve both kinds of arrows.
export function roadArrow(token: string, paint: PaintShape) {
  function stroke(x: number, y: number, a: number, b: number, head = false) {
    const length = Math.hypot(a - x, b - y);
    const u = (a - x) / length, v = (b - y) / length;
    if (head) {
      paint([[a - .51*u + .34*v, b - .51*v - .34*u], [a, b],
             [a - .51*u - .34*v, b - .51*v + .34*u]]);
      a -= .5*u;
      b -= .5*v;
    }
    paint([[x + .115*v, y - .115*u], [a + .115*v, b - .115*u],
           [a - .115*v, b + .115*u], [x - .115*v, y + .115*u]]);
  }
  const side = token.endsWith('left') ? -1 : 1;
  switch (token) {
    case 'through':
      stroke(0, -1, 0, 1, true);
      break;
    case 'left': case 'right':
      stroke(0, -1, 0, .48);
      stroke(-.115*side, .365, side, .365, true);
      break;
    case 'slight_left': case 'slight_right':
      stroke(0, -1, 0, .04);
      stroke(-.04*side, -.04, .87*side, .9, true);
      break;
    case 'merge_to_left': case 'merge_to_right':
      stroke(-.48*side, -1, -.48*side, -.38);
      stroke(-.52*side, -.42, .48*side, .32);
      stroke(.44*side, .26, .44*side, 1, true);
      break;
    case 'psv':
      stroke(-.66, -.92, -.06, .92);
      stroke(.66, -.92, .06, .92);
      stroke(-.46, -.28, .46, -.28);
      break;
    case 'sharp_left': case 'sharp_right':
      stroke(0, -1, 0, .62);
      stroke(-.04*side, .54, .91*side, -.2, true);
      break;
    case 'reverse':
      stroke(.35, -1, .35, .39);
      stroke(.415, .275, .07, .675);
      stroke(.13, .63, -.38, .63);
      stroke(-.32, .675, -.665, .275);
      stroke(-.6, .39, -.6, -.7, true);
      break;
  }
}

// Bn meshes use scene units (metres), linear RGB and +Z for the face.
// The back is plain metal. Duplicating the arrow on the back would show
// a false prohibition to traffic moving in the opposite direction.
export function installRoadSigns<Model>(models: Record<string, Model>, mesh: (draw: DrawProp) => Model, arrow: DrawArrow) {
  const metal = [.31, .33, .34, 0], white = [.95, .95, .92, 0];
  const red = [.88, .012, .012, 0], blue = [.008, .095, .55, 0], black = [.009, .01, .012, 0];
  const outline = Array.from({length: 32}, (_, i) =>
    [Math.cos(i * Math.PI / 16), Math.sin(i * Math.PI / 16)]);
  const square = [[-1,-1], [1,-1], [1,1], [-1,1]];
  const triangle = [[-1,.64],[0,-1.09],[1,.64]];
  const octagon = Array.from({length:8},(_,i)=>[Math.cos((i+.5)*Math.PI/4),Math.sin((i+.5)*Math.PI/4)]);
  const digits=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
  const segments: Record<string, number[]>={a:[0,1,.6,.095],b:[.51,.5,.095,.55],c:[.51,-.5,.095,.55],
    d:[0,-1,.6,.095],e:[-.51,-.5,.095,.55],f:[-.51,.5,.095,.55],g:[0,0,.6,.095],t:[0,0,.095,1]};
  const height = 2.54;
  for (const [key, symbol] of Object.entries({
    noEntry: null, oneWay: 'through', yield:null, stop:null,
    speed20:'20', speed40:'40', speed50:'50', speed60:'60', speed70:'70',
    no_left_turn: 'left', no_right_turn: 'right', no_u_turn: 'reverse',
    only_left_turn: 'left', only_right_turn: 'right', only_straight_on: 'through',
  })) {
    models['road_' + key] = mesh(p => {
      const shape = key==='yield' ? triangle : key==='stop' ? octagon : key === 'oneWay' ? square : outline;
      const mandatory = key === 'oneWay' || key.startsWith('only_');
      function face(points: number[][], color: number[], depth: number, width: number, halfHeight = width) {
        const side = Math.sign(depth);
        const indices = points.map(([x, y]) =>
          p.addVertex([x * width, height + y * halfHeight, depth], [0, 0, side], color));
        if (side < 0) indices.reverse();
        for (let i = 2; i < indices.length; i++) p.indices.push(indices[0], indices[i - 1], indices[i]);
      }
      p.cylinder(0, 0, -.07, [[.047,0],[.041,height + .18]], metal, 7);
      face(shape, metal, -.022, .43);
      for (let i = 0; i < shape.length; i++) {
        const a = shape[i], b = shape[(i + 1) % shape.length];
        const normal = [b[1] - a[1], a[0] - b[0], 0];
        const v = ([x, y]: number[], z: number) => p.addVertex([x * .43, height + y * .43, z], normal, metal);
        const l = v(a, -.022), r = v(b, -.022), u = v(b, .022), t = v(a, .022);
        p.indices.push(l, r, u, l, u, t);
      }
      face(shape, white, .022, .43);
      face(shape, mandatory ? blue : red, .027, .401);
      if (key==='yield') {
        face(shape,white,.033,.29);
        return;
      }
      if (key==='stop' || key.startsWith('speed')) {
        const stop=key==='stop', size=stop ? .095 : .16;
        if (!stop) face(shape,white,.033,.327);
        const text=stop ? [digits[5],'at',digits[0],'abefg'] : [...symbol!].map(n=>digits[n as unknown as number]);
        text.forEach((letters,i)=>{
          const x=(i-(text.length-1)/2)*1.48;
          for (const letter of letters) {
            const [u,v,w,h]=segments[letter];
            face(square.map(([a,b])=>[x+u+a*w,v+b*h]),stop?white:black,.039,size);
          }
        });
        return;
      }
      if (key === 'noEntry') {
        face(square, white, .034, .292, .077);
        return;
      }
      if (!mandatory) face(shape, white, .033, .327);
      const size = key === 'oneWay' ? .317 : .23;
      arrow(symbol!, points => face(points, mandatory ? white : black, .039, size));
      if (!mandatory) {
        const d = symbol === 'right' ? -1 : 1;
        const bar = [[-.27,.2], [.2,-.27], [.27,-.2], [-.2,.27]];
        if (d < 0) bar.reverse();
        face(bar, red, .046, d, 1);
      }
    });
  }
}
