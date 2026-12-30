const root = new URL('../../', import.meta.url);

export const load = (path: string) => import(new URL(path, root) as unknown as string);
