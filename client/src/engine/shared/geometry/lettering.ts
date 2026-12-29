import { vectorLength } from '../math/vector-length.ts';
import type { Vec3 } from '../math/vec3.ts';
import type { Color, MeshBuilder } from './mesh-builder.ts';

/** надпись: текст, середина низа, направление строки и наружу, высота букв, материал, цвет */
type InscriptionArgs = [text: string, origin: Vec3, direction: Vec3, outward: Vec3, letterHeight: number, material: number, color: Color];

const DEG_LETTERING = Math.PI / 180;

const LETTER_STROKES: Record<string, string> = {
  А: '0026 2640 1232',
  Б: '000646 00403303',
  В: '00063634 033341403000',
  Г: '000646',
  Д: '0040 101636 3630',
  Е: '46060040 0333',
  И: '060046 4640',
  Й: '060046 4640 1737',
  К: '0006 0346 0340',
  Л: '00163640',
  М: '0006234640',
  Н: '0006 4640 0343',
  О: '0006464000',
  П: '00064640',
  Р: '0006464303',
  С: '46060040',
  Т: '0646 2620',
  У: '060343 46401000',
  Ф: '2026 0205454202',
  Ц: '060040 4640',
  Ч: '060343 4640',
  Ш: '06004046 2620',
  Ь: '0600404303',
  Щ: '06005040 4046 2620',
  Ю: '0006 0313 1016464010',
  Я: '40460603 0343 1300',
  Ж: '0046 0640 2620',
  З: '06464000 1343',
  Э: '06464000 1343',
  '-': '1333',
  Ы: '0600202303 4640',
  Х: '0046 0640',
  0: '0006464000',
  1: '1526 2620',
  4: '3036 360242',
  7: '06464310',
};

export function addInscription(builder: MeshBuilder, ...args: InscriptionArgs) {
  const indices = builder.indices;
  const previousAll = indices.all;
  if (!indices.farIndices || indices.isMuted) {
    return addLetterStrokes(builder, ...args);
  }
  if (args[4] < 1) {
    builder.mute(() => addLetterStrokes(builder, ...args));
    return builder;
  }
  indices.all = 1;
  addLetterStrokes(builder, ...args);
  indices.all = previousAll;
  return builder;
}

/** строит надпись из плоских штрихов на стене */
function addLetterStrokes(builder: MeshBuilder, text: string, origin: Vec3, direction: Vec3, outward: Vec3, letterHeight: number, material: number, color: Color) {
  const letterWidth = letterHeight * 0.56;
  const advance = letterWidth * 1.42;
  const stroke = letterHeight * 0.075;
  const startAlong = -(text.length * advance - (advance - letterWidth)) / 2;
  const point = (along: number, up: number) => [origin[0] + direction[0] * along, origin[1] + up, origin[2] + direction[2] * along];
  [...text].forEach((letter, letterIndex) => {
    for (const polyline of (LETTER_STROKES[letter] || '').split(' ')) {
      for (let i = 0; i + 3 < polyline.length; i += 2) {
        const alongAt = (gridX: number) => startAlong + letterIndex * advance + (gridX / 4) * letterWidth;
        const from = [alongAt(+polyline[i]), (+polyline[i + 1] / 6) * letterHeight];
        const to = [alongAt(+polyline[i + 2]), (+polyline[i + 3] / 6) * letterHeight];
        const dx = to[0] - from[0];
        const dy = to[1] - from[1];
        const lengthM = vectorLength(dx, dy) || 1;
        const extendX = (dx / lengthM) * stroke * 0.9;
        const extendY = (dy / lengthM) * stroke * 0.9;
        const sideX = (-dy / lengthM) * stroke;
        const sideY = (dx / lengthM) * stroke;
        builder.face(
          [
            point(from[0] - extendX - sideX, from[1] - extendY - sideY),
            point(to[0] + extendX - sideX, to[1] + extendY - sideY),
            point(to[0] + extendX + sideX, to[1] + extendY + sideY),
            point(from[0] - extendX + sideX, from[1] - extendY + sideY),
          ],
          outward,
          material,
          color,
        );
      }
    }
  });
  return builder;
}
