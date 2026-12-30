/** загрузчик записей из папки sounds; чего нет, о том предупреждает один раз и молчит */
export type LoadClip = ReturnType<typeof createClips>;

export const createClips = (context: AudioContext, folder = 'sounds/') => {
  const asked = new Map<string, Promise<AudioBuffer | null>>();
  const request = async (name: string) => {
    const response = await fetch(`${folder}${name}.m4a`);
    if (!response.ok) throw new Error(`Звук ${name}: ${response.status}`);
    return context.decodeAudioData(await response.arrayBuffer());
  };
  return (name: string) => {
    if (!asked.has(name)) {
      asked.set(name, request(name).catch((error) => (console.warn(error.message), null)));
    }
    return asked.get(name)!;
  };
};
