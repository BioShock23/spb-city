import { DataTexture, FloatType, NearestFilter, RedFormat, RGFormat, Vector4 } from 'three';
import { getHills, heightOfLevel, hillAt, waterHillAt } from '../../shared/city/hills.ts';
import { isPetersburg } from '../../shared/city/place.ts';
import flatPointGlsl from './shaders/flat-point.glsl';
import cliffTrailGlsl from './shaders/cliff-trail.glsl';
import hillsLiftGlsl from './shaders/hills-lift.glsl';
import type { Uniform } from './shared-uniforms.ts';
import { waterVertex } from '../water/shaders.ts';

/** Холмы на экране. Свет, тени и движение считаются на плоской земле, а готовая точка поднимается на высоту земли под ней относительно земли под камерой. */

/** x: минимальный угол сетки, z: сколько ячеек в метре, w: высота земли под камерой */
const grid = new Vector4(0, 0, 0, 0);
const levels = new Vector4(0, 0, 0, 0);
const cliffGrid = new Vector4(0, 0, 0, 0);

/** Шейдеры собираются раньше, чем скачан город, поэтому о рельефе судим по самому городу. */
const hasRelief = !isPetersburg;

const heights: Uniform<DataTexture | null> = { value: null };
const cliffHeights: Uniform<DataTexture | null> = { value: null };

export const hillUniforms = hasRelief ? { uHills: heights, uHillGrid: { value: grid }, uHillLevels: { value: levels }, uCliffs: cliffHeights, uCliffGrid: { value: cliffGrid } } : {};

const LAWN = 'vec3 lawnW(vec2 p,float px,inout vec2 nn){vec4 t=mg(10.,p,2.);vec3 c=grass';
const TRAIL = 'h*.85)';

let cameraHill = 0;

export const setUpHills = () => {
  const hills = getHills();
  if (!hills) return;
  const { columns, rows, land, water, minX, minY, step } = hills;
  const pixels = new Float32Array(land.length * 2);
  for (let i = 0; i < land.length; i++) {
    pixels[i * 2] = land[i]!;
    pixels[i * 2 + 1] = water[i]!;
  }
  const texture = new DataTexture(pixels, columns, rows, RGFormat, FloatType);
  texture.minFilter = texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  grid.set(minX, minY, 1 / step, 0);
  levels.set(heightOfLevel(1), hills.levelStep, 0, 0);
  heights.value = texture;
  const { cliffs } = hills;
  const cliffTexture = new DataTexture(cliffs.land, cliffs.columns, cliffs.rows, RedFormat, FloatType);
  cliffTexture.minFilter = cliffTexture.magFilter = NearestFilter;
  cliffTexture.needsUpdate = true;
  cliffGrid.set(cliffs.minX, cliffs.minY, 1 / cliffs.step, 0);
  cliffHeights.value = cliffTexture;
};

/** Запоминает землю под камерой: от неё отсчитываются все высоты кадра. */
export const stepHills = (x: number, y: number) => {
  cameraHill = grid.w = hillAt(x, y);
};

/** На сколько земля в этой точке выше земли под камерой. */
export const riseAt = (x: number, y: number) => (getHills() ? hillAt(x, y) - cameraHill : 0);

/** На сколько вода у ближнего берега выше земли под камерой. */
export const riseOfWater = (x: number, y: number) => (getHills() ? waterHillAt(x, y) - cameraHill : 0);

/** Чем поднимать вершину: дома по ступени из свободного байта, вода по своей сетке, остальное по земле под точкой. */
const sourceOfLift = (vertex: string) => {
  if (vertex === waterVertex) return '#define LIFT waterLift(vP.xz)';
  if (isWall(vertex)) return '#define LIFT houseLift(floor(aY.w/256.))';
  const world = /out [^;]*\bvP\b/.test(vertex) ? 'vP' : 'flatPoint()';
  if (/in vec4 aN;/.test(vertex)) return `#define LIFT (aN.w==0.?landLift(${world}.xz):houseLift(aN.w<0.?aN.w+256.:aN.w))`;
  return `#define LIFT landLift((${world}).xz)`;
};

/** Дописывает подъём в конец вершинного шейдера, если тот рисует мир, а не экран. */
export const addHillLift = (vertex: string) => {
  if (!hasRelief || !vertex.includes('uVP*')) return vertex;
  // низ стены уходит под землю, чтобы под домом на склоне не было щели
  const flat = vertex.replaceAll('y0<.5?-.3:y0', 'y0<.5?-6.:y0').replace(/void\s+main\(\s*\)/, 'void flatMain()');
  return `${renameOutputs(vertex, flat)}\n${flatPointGlsl}\n${sourceOfLift(vertex)}\n${hillsLiftGlsl}`;
};

/** Стены узнаём по их описанию: низ, верх, номер дома. */
const isWall = (vertex: string) => /\baY\b/.test(vertex);

const renameOutputs = (vertex: string, text: string) => (isWall(vertex) ? text.replace(/\b(vU|vP|vS_)\b/g, '$1_') : text);

/** Шейдер газона рисует вытоптанные тропинки по всей траве. На стене обрыва их быть не должно: там никто не ходит. */
const keepTrailsOffCliffs = (fragment: string) =>
  hasRelief && fragment.includes(TRAIL) ? fragment.replace(LAWN, `${cliffTrailGlsl}\n${LAWN}`).replace(TRAIL, 'h*.85*trailAt(p))') : fragment;

/** Цоколь ниже пола красится и освещается как полоса у самого пола: на плоской земле он был бы закопан. */
const raisePlinth = (vertex: string, fragment: string) =>
  hasRelief && isWall(vertex)
    ? fragment
        .replace('in vec2 vU;', 'in vec2 vU_;\n#define vU vec2(vU_.x,max(vU_.y,.3))\n')
        .replace(/in vec3 (vP|vS_);/, 'in vec3 $1_;\n#define $1 vec3($1_.x,max($1_.y,.3),$1_.z)\n')
    : fragment;

export const fitToRelief = (vertex: string, fragment: string) => keepTrailsOffCliffs(raisePlinth(vertex, fragment));
