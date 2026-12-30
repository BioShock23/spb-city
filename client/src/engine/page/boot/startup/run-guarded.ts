const reportedErrors: Record<string, number> = {};

/** сбой одной системы не останавливает кадр, в консоль он попадает один раз */
export function runGuarded(label: string, action: () => unknown) {
  try {
    action();
  } catch (error) {
    if (!reportedErrors[label]) {
      reportedErrors[label] = 1;
      console.error(label, error);
    }
  }
}
