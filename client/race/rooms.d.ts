import type { Catalog } from './course.js';
export function createHub(catalog:Catalog, options?:{now?:()=>number;random?:()=>number}): {step():void};
