import { birdFeeders, spitParapetLine } from '../../shared/landmarks/elagin-palace.js';

export const elaginColliders = () => {
  const segments = [];
  for (let i = 0; i < 2; i++) {
    segments.push([...spitParapetLine[i], ...spitParapetLine[i + 1]]);
  }
  for (const [lionX, lionY] of [
    [-4427.8, 4581.6],
    [-4421.3, 4556],
  ]) {
    segments.push(
      [lionX - 1, lionY - 1, lionX + 1, lionY - 1],
      [lionX + 1, lionY - 1, lionX + 1, lionY + 1],
      [lionX + 1, lionY + 1, lionX - 1, lionY + 1],
      [lionX - 1, lionY + 1, lionX - 1, lionY - 1],
    );
  }
  for (const [feederX, feederY] of birdFeeders) {
    segments.push([feederX - 0.1, feederY, feederX + 0.1, feederY], [feederX, feederY - 0.1, feederX, feederY + 0.1]);
  }
  return segments;
};
