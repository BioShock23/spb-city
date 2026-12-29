export const skaterVertex = `in vec3 position,normal;in vec4 color;in vec2 aT;uniform mat4 uVP,uK[15];uniform vec3 uC[3];out vec3 vP,vN;out vec4 vK;out vec2 vT;flat out float vS;
void main(){vK=color;if(aT.y>.5)vK.rgb*=uC[int(aT.y-.5)];vT=vec2(0);vS=.3;mat4 m=uK[int(aT.x+.5)];vec4 q=m*vec4(position,1.);vP=q.xyz;vN=mat3(m)*normal;gl_Position=uVP*q;}`;

/** углы позы: lx..lk левая нога, rx..rk правая, a* и b* руки, t* корпус, h* голова, la, ra, lt, rt стопы */
export const poseKeys = [
  'lx',
  'lz',
  'lk',
  'rx',
  'rz',
  'rk',
  'ax',
  'az',
  'ak',
  'bx',
  'bz',
  'bk',
  'tx',
  'ty',
  'hx',
  'hy',
  'la',
  'ra',
  'lt',
  'rt',
];

/** фигурист: меш с костями, текущая поза P, целевая G и место на льду; имена полей читают остальные части */
export function createSkater({ host, skaterGeometry, colors }) {
  const { T: three } = host;
  const bones = Array.from(
    {
      length: 15,
    },
    () => new three.Matrix4(),
  );
  const geometry = new three.BufferGeometry();
  const mesh = host.add(
    geometry.setIndex(skaterGeometry.index),
    skaterVertex,
    host.fs,
    {
      uK: {
        value: bones,
      },
      uC: {
        value: colors.map((color) => new three.Vector3(...color)),
      },
    },
    '',
    {},
  );
  mesh.userData.on = false;
  for (const attributeName in skaterGeometry.attributes) {
    geometry.setAttribute(attributeName, skaterGeometry.attributes[attributeName]);
  }
  const pose = {};
  const targetPose = {};
  for (const key of poseKeys) {
    pose[key] = targetPose[key] = 0;
  }
  return {
    K: bones,
    m: mesh,
    P: pose,
    G: targetPose,
    ph: Math.random() * 6,
    push: 0,
    x: 0,
    y: 0,
    z: 0,
    h: 0,
    v: 0,
    b: 0,
    sp: 0,
    sc: 0,
    foot: [
      [0, 0, 1],
      [0, 0, 1],
    ],
  };
}

/** кость: сдвиг от родителя, затем повороты Y, Z, X; scratch общий, чтобы не создавать матрицы в кадре */
export function createBoneSetter(three) {
  const scratch = new three.Matrix4();
  return (out, base, x, y, z, rotX, rotY, rotZ) => {
    out.copy(base).multiply(scratch.makeTranslation(x, y, z));
    if (rotY) {
      out.multiply(scratch.makeRotationY(rotY));
    }
    if (rotZ) {
      out.multiply(scratch.makeRotationZ(rotZ));
    }
    if (rotX) {
      out.multiply(scratch.makeRotationX(rotX));
    }
    return out;
  };
}
