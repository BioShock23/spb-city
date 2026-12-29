// @ts-nocheck
const root = new URL('../../', import.meta.url);

export const load = (path) => import(new URL(path, root));
