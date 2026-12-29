// @ts-nocheck
export const createSoundFiles = (context: BaseAudioContext, folder: string) => {
  const request = async (file: string) => {
    const response = await fetch(folder + file);
    if (!response.ok) throw new Error(`Звук ${file}: ${response.status}`);
    return response;
  };
  return {
    clip: async (name) => context.decodeAudioData(await (await request(`${name}.m4a`)).arrayBuffer()),
    json: async (name) => (await request(`${name}.json`)).json(),
  };
};
