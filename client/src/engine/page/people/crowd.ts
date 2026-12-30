import { pedestrianTypes } from './crowd/pedestrian-types.ts';
import { pedestrianTypeByName } from './crowd/kit.ts';

pedestrianTypes.forEach((type) => {
  const pickColors = type.pickColors;
  const saturation = type.typeName == 'courier' ? 0.95 : 0.66;
  const brightness = type.typeName == 'courier' ? 1 : 0.88;
  const cache = new Map<string, string>();
  const mute = (color: string) => {
    if (typeof color != 'string' || color[0] != '#') {
      return color;
    }
    let muted = cache.get(color);
    if (!muted) {
      const packed = parseInt(color.slice(1), 16);
      const rgb = [packed >> 16, (packed >> 8) & 255, packed & 255];
      const gray = (rgb[0] + rgb[1] * 2 + rgb[2]) / 4;
      cache.set(
        color,
        (muted =
          '#' +
          rgb
            .map((channel) =>
              Math.round((gray + (channel - gray) * saturation) * brightness)
                .toString(16)
                .padStart(2, '0'),
            )
            .join('')),
      );
    }
    return muted;
  };
  type.pickColors = (random, isWinter) => pickColors(random, isWinter).map(mute);
});

pedestrianTypes.forEach((type, index) => (pedestrianTypeByName[type.typeName] = index));
