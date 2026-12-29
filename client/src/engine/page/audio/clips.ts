// @ts-nocheck
/** загрузчик записей из папки sounds; чего нет, о том предупреждает один раз и молчит */
export const createClips = (context, folder = 'sounds/') => {
  const asked = new Map();
  const request = async (name) => {
    const response = await fetch(`${folder}${name}.m4a`);
    if (!response.ok) throw new Error(`Звук ${name}: ${response.status}`);
    return context.decodeAudioData(await response.arrayBuffer());
  };
  return (name) => {
    if (!asked.has(name)) {
      asked.set(name, request(name).catch((error) => (console.warn(error.message), null)));
    }
    return asked.get(name);
  };
};
