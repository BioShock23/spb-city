import { vectorLength } from '../../shared/math/vector-length.js';
import { photoLook } from '../camera/film-look.js';
import { clamp, lerp, wrapAngle } from '../../shared/math/scalar.js';

export const paragliderVertex = `in vec3 position,normal;in vec4 color;in vec2 aT;uniform mat4 uW,uVP;uniform vec4 uB;uniform vec2 uRes;out vec3 vP,vN;out vec4 vK;out vec2 vT;flat out float vS;
vec3 fl(vec3 p,float c){if(p.y<2.)return p;float b=p.x>0.?uB.x:uB.y;p.y-=b*smoothstep(.5,1.,c)*.55*smoothstep(0.,2.,abs(p.x));p.y+=sin(uTime*8.+p.x*2.3+p.z*3.)*(.012+.05*uB.z)*c;float w=uB.w;return mix(vec3(p.x*.3,p.y*.45+sin(uTime*13.+p.x*3.)*.25,p.z-4.5),p,w);}
void main(){vK=color;vT=vec2(0);vS=.3;if(aT.x>1.5){vec4 a=uW*vec4(fl(position,.3),1.),b=uW*vec4(fl(normal,.3),1.);vP=a.xyz;vN=vec3(0,1,0);a=uVP*a;b=uVP*b;vec2 d=(b.xy/max(b.w,.1)-a.xy/max(a.w,.1))*uRes;d=normalize(vec2(-d.y,d.x)+1e-5);a.xy+=d*aT.y*max(.9,.004*uRes.y/max(a.w,.1))/uRes*a.w;gl_Position=a;return;}
 vec3 p=aT.x>.5?fl(position,aT.y):position;vec4 q=uW*vec4(p,1.);vP=q.xyz;vN=mat3(uW)*normal;gl_Position=uVP*q;}`;

const thermalVertex = `in vec4 position;uniform mat4 uVP;uniform vec4 uTh[3];uniform vec2 uRes,uTw;out float vA;void main(){int i=int(position.w+.5);vec4 t=uTh[i];float f=fract(position.x*7.31),hh=position.z*520.+uTime*(1.6+t.w*.7);hh=mod(hh,520.);float a=position.x*6.2832+uTime*(.25+.2*f)*(1.+.6*(1.-position.y)),r=t.z*(.15+.85*sqrt(position.y))*(.6+.4*hh/520.);
 vec3 p=vec3(t.x+cos(a)*r+uTw.x*hh,4.+hh,t.y+sin(a)*r+uTw.y*hh);vec4 q=uVP*vec4(p,1);gl_Position=q;float s=(.3+.35*f)*uRes.y/max(q.w,.1);gl_PointSize=clamp(s,2.6,uRes.y*.012);vA=t.w>0.?min(1.,.35+s/5.)*smoothstep(0.,40.,hh)*smoothstep(520.,380.,hh)*smoothstep(900.,500.,q.w)*smoothstep(3.,14.,q.w):0.;}`;

const thermalFragment =
  'in float vA;out vec4 O;void main(){float d=length(gl_PointCoord-.5)*2.;O=vec4(mix(vec3(3.4,2.5,1.05),vec3(1.5,1.05,.5),uNight),vA*.85*smoothstep(1.,.2,d));}';

/** сетка параплана: крыло, пилот и стропы */
function buildParagliderGeometry(THREE) {
  const positions = [];
  const normals = [];
  const colors = [];
  const lineCoords = [];
  const indices = [];
  const addVertex = (point, normal, color, lineCoord) => {
    positions.push(...point);
    normals.push(...normal);
    colors.push(...color);
    lineCoords.push(...lineCoord);
    return positions.length / 3 - 1;
  };
  const canopyRed = [1, 0, 0.19, 0];
  const canopyWhite = [0.92, 0.9, 0.88, 0];
  const canopyLime = [0.8, 1, 0.04, 0];
  const black = [0.03, 0.03, 0.04, 0];
  const cellCount = 26;
  const halfArc = 1.06;
  const arcRadius = 5.3;
  const cellSubdivisions = 3;
  const airfoilProfile = (chord) =>
    5 * (0.2969 * Math.sqrt(chord) - 0.126 * chord - 0.3516 * chord * chord + 0.2843 * chord ** 3 - 0.1036 * chord ** 4);
  const chordStations = [0, 0.015, 0.05, 0.12, 0.24, 0.4, 0.6, 0.8, 1];
  const getCanopyPoint = (span, chord, isUpperSurface) => {
    const arcAngle = ((span / cellCount) * 2 - 1) * halfArc;
    const cellFraction = span % 1;
    const cellBulge = Math.sin(Math.PI * cellFraction);
    const chordLength = 2.75 * (1 - 0.62 * Math.pow(Math.abs(arcAngle) / halfArc, 3.2));
    const thickness = 0.17 * chordLength * airfoilProfile(chord) * (isUpperSurface ? 1.25 + 0.16 * cellBulge : -0.32 - 0.1 * cellBulge);
    const radius = arcRadius + thickness + chordLength * 0.03 * cellBulge;
    return [Math.sin(arcAngle) * radius * 1.02, 1.3 + Math.cos(arcAngle) * radius, (0.32 - chord) * chordLength + 0.1];
  };
  for (const isUpper of [1, 0]) {
    for (let cell = 0; cell < cellCount; cell++) {
      const fromCenter = Math.abs(cell - cellCount / 2 + 0.5);
      const cellColor = fromCenter < 1.6 ? canopyWhite : fromCenter > 10.4 ? canopyLime : fromCenter > 8.4 ? canopyWhite : canopyRed;
      const shadedColor = isUpper ? cellColor : cellColor.map((channel) => channel * 1.1);
      const columns = [];
      for (let k = 0; k <= cellSubdivisions; k++) {
        const span = cell + (k / cellSubdivisions) * 0.9999;
        columns.push(
          chordStations.map((chord, j) => {
            const point = getCanopyPoint(span, chord, isUpper);
            const epsilon = 0.004;
            const chordTangent = getCanopyPoint(span, Math.min(1, chord + epsilon), isUpper).map(
              (coordinate, axis) => coordinate - getCanopyPoint(span, Math.max(0, chord - epsilon), isUpper)[axis],
            );
            const spanTangent = getCanopyPoint(Math.min(cellCount - 0.0001, span + 0.02), chord, isUpper).map(
              (coordinate, axis) => coordinate - getCanopyPoint(Math.max(0, span - 0.02), chord, isUpper)[axis],
            );
            let normal = [
              chordTangent[1] * spanTangent[2] - chordTangent[2] * spanTangent[1],
              chordTangent[2] * spanTangent[0] - chordTangent[0] * spanTangent[2],
              chordTangent[0] * spanTangent[1] - chordTangent[1] * spanTangent[0],
            ];
            const magnitude = vectorLength(...normal) || 1;
            const facing = normal[1] > 0 == !!isUpper ? 1 : -1;
            normal = normal.map((component) => (component / magnitude) * facing);
            return addVertex(point, normal, !isUpper && j < 3 ? black : shadedColor, [1, chord]);
          }),
        );
      }
      for (let i = 0; i < cellSubdivisions; i++) {
        for (let j = 0; j < chordStations.length - 1; j++) {
          indices.push(columns[i][j], columns[i + 1][j], columns[i + 1][j + 1], columns[i][j], columns[i + 1][j + 1], columns[i][j + 1]);
        }
      }
    }
  }
  const addTaperedTube = (from, to, radiusFrom, radiusTo, color, sides = 8) => {
    const delta = to.map((coordinate, axis) => coordinate - from[axis]);
    const tubeLength = vectorLength(...delta);
    const direction = delta.map((component) => component / tubeLength);
    const helperAxis = Math.abs(direction[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0];
    const side = [
      direction[1] * helperAxis[2] - direction[2] * helperAxis[1],
      direction[2] * helperAxis[0] - direction[0] * helperAxis[2],
      direction[0] * helperAxis[1] - direction[1] * helperAxis[0],
    ];
    const magnitude = vectorLength(...side);
    const sideUnit = side.map((component) => component / magnitude);
    const binormal = [
      direction[1] * sideUnit[2] - direction[2] * sideUnit[1],
      direction[2] * sideUnit[0] - direction[0] * sideUnit[2],
      direction[0] * sideUnit[1] - direction[1] * sideUnit[0],
    ];
    const rings = [];
    for (let ringEnd = 0; ringEnd < 2; ringEnd++) {
      const ring = [];
      for (let k = 0; k <= sides; k++) {
        const angle = (k / sides) * 6.2832;
        const cosAngle = Math.cos(angle);
        const sinAngle = Math.sin(angle);
        const normal = sideUnit.map((component, axis) => component * cosAngle + binormal[axis] * sinAngle);
        ring.push(
          addVertex(
            (ringEnd ? to : from).map((coordinate, axis) => coordinate + normal[axis] * (ringEnd ? radiusTo : radiusFrom)),
            normal,
            color,
            [0, 0],
          ),
        );
      }
      rings.push(ring);
    }
    for (let k = 0; k < sides; k++) {
      indices.push(rings[0][k], rings[0][k + 1], rings[1][k + 1], rings[0][k], rings[1][k + 1], rings[1][k]);
    }
  };
  const addEllipsoid = (center, radius, color, stretch = [1, 1, 1], segments = 10) => {
    let previousRing;
    for (let j = 0; j <= segments; j++) {
      const polar = (j / segments) * Math.PI;
      const ring = [];
      for (let i = 0; i <= segments; i++) {
        const azimuth = (i / segments) * 6.2832;
        const normal = [Math.sin(polar) * Math.cos(azimuth), Math.cos(polar), Math.sin(polar) * Math.sin(azimuth)];
        ring.push(
          addVertex(
            center.map((coordinate, axis) => coordinate + normal[axis] * radius * stretch[axis]),
            normal,
            color,
            [0, 0],
          ),
        );
      }
      if (previousRing) {
        for (let i = 0; i < segments; i++) {
          indices.push(previousRing[i], previousRing[i + 1], ring[i + 1], previousRing[i], ring[i + 1], ring[i]);
        }
      }
      previousRing = ring;
    }
  };
  const harnessNavy = [0.035, 0.037, 0.05, 0];
  const jacketOrange = [1, 0.32, 0.03, 0];
  const skinColor = [0.62, 0.36, 0.25, 0];
  const riserYellow = [1, 0.62, 0.06, 0];
  addEllipsoid([0, -0.12, -0.18], 0.36, harnessNavy, [0.72, 0.8, 1.15]);
  addTaperedTube([0, -0.14, 0], [0, -0.02, 1.05], 0.29, 0.17, harnessNavy);
  addEllipsoid([0, -0.02, 1.05], 0.17, riserYellow, [1, 1, 0.9]);
  addTaperedTube([0, -0.02, -0.16], [0, 0.44, -0.3], 0.2, 0.22, jacketOrange);
  addEllipsoid([0, 0.46, -0.3], 0.215, jacketOrange, [1.12, 0.6, 0.85]);
  addTaperedTube([0, 0.5, -0.3], [0, 0.64, -0.28], 0.07, 0.07, skinColor);
  addEllipsoid([0, 0.78, -0.26], 0.165, canopyWhite, [0.95, 1, 1.08]);
  addEllipsoid([0, 0.77, -0.17], 0.115, black, [1, 0.62, 0.9]);
  for (const side of [1, -1]) {
    addTaperedTube([side * 0.22, 0.46, -0.3], [side * 0.42, 0.72, -0.12], 0.075, 0.06, jacketOrange);
    addTaperedTube([side * 0.42, 0.72, -0.12], [side * 0.36, 1.08, -0.06], 0.058, 0.045, jacketOrange);
    addEllipsoid([side * 0.36, 1.12, -0.05], 0.052, skinColor);
    addTaperedTube([side * 0.2, 0.1, -0.1], [side * 0.27, 1.2, 0.02], 0.016, 0.014, black, 5);
  }
  const addLine = (from, to, color) => {
    const corners = [
      addVertex(from, to, color, [2, 1]),
      addVertex(from, to, color, [2, -1]),
      addVertex(to, from, color, [2, -1]),
      addVertex(to, from, color, [2, 1]),
    ];
    indices.push(corners[0], corners[1], corners[2], corners[2], corners[1], corners[3]);
  };
  const lineColor = [0.16, 0.12, 0.16, 0];
  for (const side of [1, -1]) {
    const carabiner = [side * 0.27, 1.2, 0.02];
    for (const chord of [0.12, 0.42, 0.7]) {
      for (let i = 0; i < 6; i++) {
        addLine(carabiner, getCanopyPoint(cellCount / 2 + side * (1.2 + i * 2.1), chord, 0), lineColor);
      }
    }
    const brakePulley = [side * 1.7, 4.2, -1];
    addLine([side * 0.36, 1.14, -0.05], brakePulley, riserYellow);
    for (let i = 0; i < 4; i++) {
      addLine(brakePulley, getCanopyPoint(cellCount / 2 + side * (3 + i * 2.6), 0.99, 0), riserYellow);
    }
  }
  const geometry = new THREE.BufferGeometry();
  for (const [attributeName, attributeArray, itemSize] of [
    ['position', positions, 3],
    ['normal', normals, 3],
    ['color', colors, 4],
    ['aT', lineCoords, 2],
  ]) {
    geometry.setAttribute(attributeName, new THREE.BufferAttribute(new Float32Array(attributeArray), itemSize));
  }
  geometry.setIndex(indices);
  return geometry;
}

/** полёт на параплане: физика, термики, вариометр, камера, посадка */
export function createParaglider(game) {
  const { T: THREE, pl: player } = game;
  const wingMatrix = new THREE.Matrix4();
  const wingShapeUniform = {
    value: new THREE.Vector4(0, 0, 0, 1),
  };
  const thermalsUniform = {
    value: [0, 1, 2].map(() => new THREE.Vector4()),
  };
  const driftUniform = {
    value: new THREE.Vector2(),
  };
  const wingMesh = game.add(
    buildParagliderGeometry(THREE),
    paragliderVertex,
    game.fs,
    {
      uW: {
        value: wingMatrix,
      },
      uB: wingShapeUniform,
    },
    '',
    {},
  );
  wingMesh.userData.on = false;
  const particlesPerThermal = 420;
  const particleSeeds = new Float32Array(particlesPerThermal * 12);
  for (let i = 0; i < particlesPerThermal * 3; i++) {
    particleSeeds.set([Math.random(), Math.random(), Math.random(), (i / particlesPerThermal) | 0], i * 4);
  }
  const thermalPoints = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(particleSeeds, 4)),
    game.sh(
      thermalVertex,
      thermalFragment,
      {
        uTh: thermalsUniform,
        uTw: driftUniform,
      },
      {
        transparent: true,
        depthWrite: false,
      },
    ),
  );
  thermalPoints.frustumCulled = false;
  thermalPoints.renderOrder = 6;
  thermalPoints.visible = false;
  game.scene.add(thermalPoints);
  const glider = {
    mesh: wingMesh,
    on: false,
    v: 0,
    vz: 0,
    b: 0,
    h: 0,
    up: 0,
  };
  let sinceLookTime = 9;
  let lastYaw = 0;
  let cameraDistance = 12;
  let flightTime = 0;
  let flownDistance = 0;
  let maxHeight = 0;
  let inflation = 1;
  const unusedZero = 0;
  let wingPitch = 0;
  let lastX = 0;
  let lastY = 0;
  let crashCooldown = 0;
  let varioOscillator = null;
  let varioGain = null;
  let beepTimer = 0;
  let nearThermals = [];
  let thermalScanTimer = 0;
  const scratchMatrix = new THREE.Matrix4();
  const thermalCellSize = 370;
  const fixedThermals = [
    [40, -190],
    [-640, -600],
    [-430, -470],
    [610, -330],
    [-60, 1160],
    [380, 40],
    [-330, 120],
  ];
  const hashCell = (cellX, cellY, salt) => {
    const hashed = Math.sin(cellX * 127.1 + cellY * 311.7 + salt * 74.7) * 43758.5453;
    return hashed - Math.floor(hashed);
  };
  function findThermals() {
    const thermals = [];
    for (const [x, y] of fixedThermals) {
      thermals.push([x, y, 80, 4.6]);
    }
    const playerCellX = Math.floor(player.x / thermalCellSize);
    const playerCellY = Math.floor(player.y / thermalCellSize);
    for (let cellX = playerCellX - 2; cellX < playerCellX + 3; cellX++) {
      for (let cellY = playerCellY - 2; cellY < playerCellY + 3; cellY++) {
        if (hashCell(cellX, cellY, 1) > 0.62) {
          continue;
        }
        const x = (cellX + 0.15 + 0.7 * hashCell(cellX, cellY, 2)) * thermalCellSize;
        const y = (cellY + 0.15 + 0.7 * hashCell(cellX, cellY, 3)) * thermalCellSize;
        if (fixedThermals.some((fixedSpot) => vectorLength(fixedSpot[0] - x, fixedSpot[1] - y) < 230)) {
          continue;
        }
        const isOverWater = game.water(x, y);
        thermals.push([x, y, 58 + 34 * hashCell(cellX, cellY, 4), (3 + 2.6 * hashCell(cellX, cellY, 5)) * (isOverWater ? 0.55 : 1)]);
      }
    }
    nearThermals = thermals
      .map((thermal) => [vectorLength(thermal[0] - player.x, thermal[1] - player.y), thermal])
      .sort((a, b) => a[0] - b[0])
      .slice(0, 3)
      .map((entry) => entry[1]);
    nearThermals.forEach((thermal, i) => thermalsUniform.value[i].set(thermal[0], -thermal[1], thermal[2], thermal[3]));
  }
  function getThermalLift(x, y, height) {
    let lift = 0;
    const drift = driftUniform.value;
    for (const thermal of nearThermals) {
      const distanceRatio =
        vectorLength(x - thermal[0] - drift.x * (height - 4), y - thermal[1] + drift.y * (height - 4)) /
        (thermal[2] * (0.6 + (0.4 * height) / 520));
      lift +=
        thermal[3] *
        (1.3 * Math.exp(-distanceRatio * distanceRatio * 1.1) - 0.22 * Math.exp(-3 * (distanceRatio - 1.7) * (distanceRatio - 1.7)));
    }
    return lift * clamp(height / 35, 0.35, 1) * clamp((620 - height) / 160, 0, 1);
  }
  glider.lift = getThermalLift;
  glider.near = findThermals;
  function updateVariometer(dt) {
    const audioContext = game.ac();
    if (
      !(!audioContext || !game.snd()) &&
      (varioOscillator ||
        ((varioOscillator = audioContext.createOscillator()),
        (varioOscillator.type = 'triangle'),
        (varioGain = audioContext.createGain()),
        (varioGain.gain.value = 0),
        varioOscillator.connect(varioGain).connect(game.out() || audioContext.destination),
        varioOscillator.start()),
      (beepTimer -= dt),
      glider.vz > 0.35 && beepTimer < 0)
    ) {
      const frequency = 520 + clamp(glider.vz, 0, 7) * 95;
      const beepDuration = clamp(0.17 - glider.vz * 0.014, 0.07, 0.2);
      beepTimer = beepDuration * 2.1;
      varioOscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
      varioGain.gain.cancelScheduledValues(audioContext.currentTime);
      varioGain.gain.setTargetAtTime(0.028, audioContext.currentTime, 0.006);
      varioGain.gain.setTargetAtTime(0, audioContext.currentTime + beepDuration, 0.012);
    }
  }
  glider.start = (launchMode) => {
    let heading = player.yaw;
    const startHeight = player.y3;
    if (launchMode != 'fly') {
      const getClearDistance = (direction) => {
        for (let distance = 4; distance < 75; distance += 5) {
          if (
            game.H(player.x + Math.sin(direction) * distance, player.y + Math.cos(direction) * distance) >
            startHeight + 2 - distance * 0.06
          ) {
            return distance;
          }
        }
        return 99;
      };
      let bestScore = -1;
      for (let i = 0; i < 24; i++) {
        const angleOffset = (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 0.2618;
        const score = getClearDistance(player.yaw + angleOffset) - Math.abs(angleOffset) * 9;
        if (score > bestScore) {
          bestScore = score;
          heading = player.yaw + angleOffset;
        }
      }
    }
    glider.on = true;
    glider.h = heading;
    glider.b = 0;
    glider.v = launchMode == 'fly' ? 14 : 9;
    glider.vz = launchMode == 'fly' ? 0 : 3.2;
    glider.up = launchMode == 'fly' ? 1.5 : 5;
    flightTime = 0;
    flownDistance = 0;
    maxHeight = startHeight;
    inflation = launchMode == 'fly' ? 0.1 : 0.35;
    sinceLookTime = 9;
    wingPitch = 0;
    crashCooldown = 0;
    player.y3 += launchMode == 'fly' ? 0 : 1.2;
    lastX = player.x;
    lastY = player.y;
    player.pitch = -0.12;
    lastYaw = player.yaw;
    cameraDistance = 5;
    findThermals();
  };
  glider.stop = () => {
    if (glider.on) {
      glider.on = false;
      thermalPoints.visible = false;
      wingMesh.userData.on = false;
      photoLook.roll = 0;
      if (varioGain) {
        varioGain.gain.setTargetAtTime(0, game.ac().currentTime, 0.02);
      }
    }
  };
  glider.info = () => ({
    m: flownDistance,
    s: flightTime,
    top: maxHeight,
  });
  glider.step = (dt, speedInput, turnInput) => {
    if (!glider.on) {
      return;
    }
    flightTime += dt;
    const wind = game.wind();
    const storm = game.storm();
    if ((thermalScanTimer -= dt) < 0) {
      thermalScanTimer = 0.7;
      findThermals();
      driftUniform.value.set(wind[0] * 0.09, wind[1] * 0.09);
    }
    inflation = Math.min(1, inflation + dt * (0.35 + inflation * 1.2));
    speedInput = clamp(speedInput, -1, 1);
    turnInput = clamp(turnInput, -1, 1);
    glider.b +=
      (turnInput * 0.74 + (Math.sin(flightTime * 1.3) + Math.sin(flightTime * 2.9 + 1)) * (0.012 + 0.05 * storm) - glider.b) *
      Math.min(1, dt * 1.9);
    const targetSpeed = 12.5 + (speedInput > 0 ? speedInput * 7.5 : speedInput * 4.7);
    const previousSpeed = glider.v;
    glider.v += (targetSpeed - glider.v) * Math.min(1, dt * (speedInput < 0 ? 1.5 : 0.8));
    const turnStep = ((9.8 * Math.tan(glider.b)) / Math.max(8, glider.v)) * 1.15 * dt;
    glider.h += turnStep;
    glider.up = Math.max(0, glider.up - dt * 1.1);
    const tanBank = Math.tan(glider.b);
    const sinkRate = (1.02 + (speedInput > 0 ? speedInput * 1.7 : -speedInput * 0.1)) * (1 + tanBank * tanBank * 0.7);
    const thermalLift = getThermalLift(player.x, player.y, player.y3);
    const energyLift = clamp(((previousSpeed * previousSpeed - glider.v * glider.v) / 19.6 / Math.max(dt, 0.004)) * 0.8, -2.5, 3.2);
    const targetClimb =
      -sinkRate + thermalLift + glider.up + energyLift + (Math.sin(flightTime * 2.1) + Math.sin(flightTime * 3.7)) * (0.12 + 0.9 * storm);
    glider.vz += (targetClimb - glider.vz) * Math.min(1, dt * 2.2);
    let x = player.x + (Math.sin(glider.h) * glider.v + wind[0]) * dt;
    let y = player.y + (Math.cos(glider.h) * glider.v - wind[1]) * dt;
    let height = Math.min(1400, player.y3 + glider.vz * dt);
    crashCooldown -= dt;
    const roofHeight = game.H(x, y);
    const isBlocked = roofHeight > 0 ? height - 0.9 < roofHeight : flightTime > 3 && height < 40 && game.sol(x, y);
    if (roofHeight > 0 && flightTime < 14 && flightTime > 2 && flownDistance < 130 && height - roofHeight < 7) {
      glider.up = Math.max(glider.up, 2.6);
    }
    if (roofHeight > 0 && flightTime < 9 && height - 1.4 < roofHeight && height > roofHeight - 4) {
      height = Math.max(height, roofHeight + 1.4);
      glider.vz = Math.max(glider.vz, 1.2);
    } else if (isBlocked) {
      if (roofHeight > 0 && height - 0.9 > roofHeight - 1.6 - Math.max(0, -glider.vz) * dt && glider.vz < 1 && flightTime > 1.5) {
        return game.land('roof', [x, y, roofHeight]);
      }
      const isWallOnLeft = game.H(player.x + Math.sin(glider.h - 1) * 9, player.y + Math.cos(glider.h - 1) * 9) > height;
      const turnSign = isWallOnLeft ? 1 : -1;
      glider.h += turnSign * (crashCooldown > 0 ? 0.5 : 1.5);
      glider.b = turnSign * 0.5;
      glider.v *= 0.6;
      glider.vz = Math.max(glider.vz, 0.6);
      glider.up = Math.max(glider.up, 1.2);
      if (crashCooldown <= 0) {
        game.bump(0.4);
      }
      crashCooldown = 0.8;
      x = player.x;
      y = player.y;
    }
    player.x = x;
    player.y = y;
    player.y3 = player.ry = height;
    flownDistance += vectorLength(x - lastX, y - lastY);
    lastX = x;
    lastY = y;
    maxHeight = Math.max(maxHeight, height);
    const waterLevel = game.wl();
    const ground = game.ground(x, y, height);
    if (ground !== null && height - 0.75 <= ground) {
      return game.land('walk', [x, y, ground]);
    }
    if (ground === null && height - 0.6 <= waterLevel && game.water(x, y)) {
      return game.land('water', [x, y]);
    }
    if (height < -1 && ground !== null) {
      return game.land('walk', [x, y, 0.15]);
    }
    wingPitch += ((glider.v - 12.5) * 0.022 - glider.vz * 0.012 - wingPitch) * Math.min(1, dt * 3);
    const brakeBoth = Math.max(0, -speedInput) * 0.8;
    wingShapeUniform.value.set(
      lerp(wingShapeUniform.value.x, clamp(brakeBoth + Math.max(0, -turnInput) * 0.7, 0, 1), Math.min(1, dt * 6)),
      lerp(wingShapeUniform.value.y, clamp(brakeBoth + Math.max(0, turnInput) * 0.7, 0, 1), Math.min(1, dt * 6)),
      lerp(wingShapeUniform.value.z, storm + Math.max(0, 1 - inflation), 0.1),
      inflation * inflation * (3 - 2 * inflation),
    );
    if (Math.abs(player.yaw - lastYaw) > 0.0001) {
      sinceLookTime = 0;
    } else {
      sinceLookTime += dt;
    }
    player.yaw += turnStep * 0.8;
    if (sinceLookTime > 1.6) {
      player.yaw += wrapAngle(glider.h - player.yaw) * Math.min(1, dt * 1.7);
      player.pitch += (-0.12 - player.pitch) * Math.min(1, dt * 1.1);
    }
    lastYaw = player.yaw;
    photoLook.roll = -glider.b * 0.36;
    updateVariometer(dt);
  };
  glider.cam = (cameraPosition, dt) => {
    const cosPitch = Math.cos(player.pitch);
    const forwardX = Math.sin(player.yaw) * cosPitch;
    const forwardY = Math.cos(player.yaw) * cosPitch;
    const forwardZ = Math.sin(player.pitch);
    const maxDistance = innerWidth < innerHeight ? 15 : 12;
    let distance = 3;
    for (; distance < maxDistance;) {
      const nextDistance = distance + 1;
      const x = player.x - forwardX * nextDistance;
      const y = player.y - forwardY * nextDistance;
      const z = player.y3 + 2.4 - forwardZ * nextDistance;
      if (game.inB(x, y) && game.H(x, y) > z - 0.6) {
        break;
      }
      distance = nextDistance;
    }
    cameraDistance = lerp(cameraDistance, distance, distance < cameraDistance ? 0.4 : Math.min(1, dt * 2));
    cameraPosition.set(
      player.x - forwardX * cameraDistance,
      Math.max(
        game.wl() + 0.6,
        game.water(player.x - forwardX * cameraDistance, player.y - forwardY * cameraDistance) ? -9 : 0.8,
        player.y3 + 2.4 * Math.min(1, cameraDistance / 8) - forwardZ * cameraDistance,
      ),
      -(player.y - forwardY * cameraDistance),
    );
  };
  glider.draw = (isVisible) => {
    wingMesh.userData.on = isVisible;
    thermalPoints.visible = isVisible && player.y3 < 900;
    if (isVisible) {
      wingMatrix
        .makeRotationY(Math.PI - glider.h)
        .multiply(scratchMatrix.makeRotationX(wingPitch))
        .multiply(scratchMatrix.makeRotationZ(glider.b * 1.05));
      wingMatrix.setPosition(pilotPosition[0], pilotPosition[1], pilotPosition[2]);
      const elements = wingMatrix.elements;
      game.own(pilotPosition[0] + elements[4] * 3, pilotPosition[1] + elements[5] * 3, pilotPosition[2] + elements[6] * 3, 8, wingMatrix);
    }
  };
  const pilotPosition = [0, 0, 0];
  glider.at = (x, y, height) => {
    pilotPosition[0] = x;
    pilotPosition[1] = height;
    pilotPosition[2] = -y;
  };
  return glider;
}
