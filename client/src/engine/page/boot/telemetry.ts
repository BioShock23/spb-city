// @ts-nocheck
export const reportStage = (stage, details) => {
  try {
    if (self.__bt) {
      self.__bt(stage, details);
    }
  } catch {}
};
