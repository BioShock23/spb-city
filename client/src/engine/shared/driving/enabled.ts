// @ts-nocheck
// Bundles opt into the city extensions. Plain module consumers default to the upstream configuration.
export const cityEnabled = globalThis.__SPB_CITY__ === true;
