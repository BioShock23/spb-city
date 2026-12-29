// @ts-nocheck
export const toLinearRgb = (color: string) => {
  if (Array.isArray(color)) {
    return color;
  }
  const packed = parseInt(color.slice(1), 16);
  return [packed >> 16, (packed >> 8) & 255, packed & 255].map((channel) => Math.pow(channel / 255, 2.2));
};
