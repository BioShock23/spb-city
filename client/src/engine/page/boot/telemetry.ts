declare global {
  /** отчёт о ходе загрузки, ставит страница */
  var __bt: ((stage: string, details?: string | number) => void) | undefined;
  /** этап, на котором страница умерла в прошлый раз */
  var __died: string | undefined;

  interface Navigator {
    deviceMemory?: number;
    getBattery?(): Promise<BatteryManager>;
  }

  interface BatteryManager extends EventTarget {
    charging: boolean;
    onchargingchange: (() => void) | null;
  }
}

export const reportStage = (stage: string, details?: string | number) => {
  try {
    if (self.__bt) {
      self.__bt(stage, details);
    }
  } catch {}
};
