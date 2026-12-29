// @ts-nocheck
export const reportStage = (stage: string, details?) => {
  try {
    if (self.__bt) {
      self.__bt(stage, details);
    }
  } catch {}
};
