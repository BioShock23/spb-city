import { cityEnabled } from '../../shared/driving/enabled.ts';

// Use lean defaults on first launch without overwriting saved settings or disabling manual weather.
export const cityGraphics = cityEnabled && new URLSearchParams(globalThis.location?.search).get('effects') !== 'full';
