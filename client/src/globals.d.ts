/** модели машин и оружия, которые подставляет сборщик, см. scripts/bundle.ts */
declare const __SPB_MODELS__: Record<string, { count: number; buffer: string }>;

declare module 'gun-models' {
  const models: Record<string, unknown>;
  export default models;
}
