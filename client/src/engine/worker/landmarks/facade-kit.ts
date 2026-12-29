import { addDoubleEagle, addStatueBust, addWingedGlory, withFarBox } from '../../shared/landmarks/statues.ts';
import { addColumn, addPediment, statuePatina, trimWhite } from './facade-kit/kit.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../shared/geometry/relief-primitives.ts';
import type { Color, MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import type { Flag } from '../../shared/math/scalar.ts';

/** портик: z плоскость стены, out вынос колонн, g подъём фронтона, step ступени, back глубина крыши за стеной */
export interface PorticoOptions {
  z?: number;
  out?: number;
  tympanumColor?: Color;
  trimColor?: Color;
  stepColor?: Color;
  entablatureHeight?: number;
  g?: number;
  hasRelief?: Flag;
  step?: Flag;
  relief?: Color;
  /** цвет капителей */
  cap?: Color;
  back?: number;
}

export const addSeatedStatue = withFarBox(addStatueBust);

export const addTrophyStatue = withFarBox(addWingedGlory);

export const addEagleStatue = withFarBox(addDoubleEagle);

/** портик: колонны, антаблемент и фронтон с рельефом */
export function addPortico(builder: MeshBuilder, x: number, porticoWidth: number, columnCount: number, y: number, columnHeight: number, radius: number, options: PorticoOptions = {}) {
  const {
    z: backZ = 0,
    out: projection = 1.6,
    tympanumColor,
    trimColor: color = trimWhite,
    stepColor: unusedStepColor = [196, 204, 206],
    entablatureHeight = 2.2,
    g: pedimentRise = porticoWidth * 0.13,
    hasRelief = 1,
    step: hasPlinth = 1,
    relief: reliefColor = statuePatina,
  } = options;
  const frontZ = backZ + projection;
  if (hasPlinth) {
    builder.box(x, 0, backZ + projection / 2 + 0.4, porticoWidth + 2, y, projection + 1.8, 2, [158, 150, 142]);
  }
  for (let i = 0; i < columnCount; i++) {
    addColumn(
      builder,
      x - porticoWidth / 2 + radius + ((porticoWidth - 2 * radius) * i) / (columnCount - 1),
      y,
      frontZ,
      radius,
      columnHeight,
      color,
      options.cap || color,
      8,
    );
  }
  addWallSlab(builder, x, y + columnHeight, porticoWidth + 0.6, entablatureHeight * 0.62, backZ, frontZ + radius * 1.1, color, 15, 5);
  addWallSlab(
    builder,
    x,
    y + columnHeight + entablatureHeight * 0.62,
    porticoWidth + 1.5,
    entablatureHeight * 0.38,
    backZ,
    frontZ + radius * 1.1 + 0.55,
    color,
  );
  if (pedimentRise) {
    addPediment(
      builder,
      x,
      y + columnHeight + entablatureHeight,
      porticoWidth + 1.6,
      pedimentRise + 0.35,
      backZ - (options.back || 0),
      frontZ + radius * 1.1 + 0.6,
      color,
    );
    const innerWidth = porticoWidth - 1.6;
    addFlatPolygon(
      builder,
      [
        [x - innerWidth / 2, y + columnHeight + entablatureHeight + 0.35],
        [x + innerWidth / 2, y + columnHeight + entablatureHeight + 0.35],
        [x, y + columnHeight + entablatureHeight + pedimentRise - 0.25],
      ],
      frontZ + radius * 1.1 + 0.63,
      tympanumColor || color,
    );
    if (hasRelief) {
      for (let k = -3; k <= 3; k++) {
        const distance = Math.abs(k);
        const reliefHeight = pedimentRise * (0.5 - distance * 0.11);
        if (reliefHeight > 0.35) {
          addMedallion(
            builder,
            x + k * porticoWidth * 0.085,
            y + columnHeight + entablatureHeight + 0.35 + reliefHeight * 0.72,
            frontZ + radius * 1.1 + 0.62,
            Math.min(porticoWidth * 0.035, reliefHeight * 0.6),
            reliefHeight * 0.7,
            reliefColor,
            0.3,
            7,
          );
        }
      }
    }
  }
  return builder;
}
