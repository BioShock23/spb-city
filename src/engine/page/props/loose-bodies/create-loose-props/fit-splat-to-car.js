/** самая дальняя точка кузова на луче вдоль outAxis: across и height задают место луча */
const surfaceAt = ({ positions, indices, sideSign, outAxis }, across, height) => {
  const acrossAxis = 2 - outAxis;
  let best = -9;
  for (let i = 0; i < indices.length; i += 3) {
    const ia = indices[i] * 3;
    const ib = indices[i + 1] * 3;
    const ic = indices[i + 2] * 3;
    const ax = positions[ia + acrossAxis] - across;
    const ay = positions[ia + 1] - height;
    const bx = positions[ib + acrossAxis] - across;
    const by = positions[ib + 1] - height;
    const cx = positions[ic + acrossAxis] - across;
    const cy = positions[ic + 1] - height;
    const w0 = bx * cy - cx * by;
    const w1 = cx * ay - ax * cy;
    const w2 = ax * by - bx * ay;
    if ((w0 < 0 || w1 < 0 || w2 < 0) && (w0 > 0 || w1 > 0 || w2 > 0)) {
      continue;
    }
    const area = w0 + w1 + w2;
    if (Math.abs(area) < 1e-7) {
      continue;
    }
    const depth = (sideSign * (positions[ia + outAxis] * w0 + positions[ib + outAxis] * w1 + positions[ic + outAxis] * w2)) / area;
    if (depth > best) {
      best = depth;
    }
  }
  return best;
};

/** прижимает пятно к кузову: ищет поверхность чуть выше и чуть ниже места удара и берёт наклон между ними */
export const fitSplatToCar = (splat, geometry) => {
  const positions = geometry && geometry.attributes.position && geometry.attributes.position.array;
  const indices = geometry && geometry.index && geometry.index.array;
  if (!positions || !indices) {
    return;
  }
  const isSideHit = Math.abs(splat.sideNormal) > 0.6;
  const sideSign = isSideHit ? -Math.sign(splat.sideNormal) : Math.sign(splat.forwardNormal);
  const outAxis = isSideHit ? 0 : 2;
  const body = { positions, indices, sideSign, outAxis };
  const across = isSideHit ? splat.forwardOffset : -splat.sideOffset;
  const height = Math.max(0.45, splat.heightOffset);
  const above = surfaceAt(body, across, height + 0.07);
  const below = surfaceAt(body, across, height - 0.09);
  if (below < 0.3 || above < 0.3) {
    return;
  }
  const surface = Math.max(surfaceAt(body, across, height), (below + above) / 2) + 0.03;
  if (isSideHit) {
    splat.sideOffset = -sideSign * surface;
  } else {
    splat.forwardOffset = sideSign * surface;
  }
  splat.heightOffset = height;
  splat.upNormal = Math.max(-0.3, Math.min(1.5, (below - above) / 0.16));
};
