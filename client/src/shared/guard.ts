export type Guard = ReturnType<typeof createGuard>;

/** Сбой одного действия не мешает остальным. В консоль каждое жалуется один раз. */
export const createGuard = (complain: (title: string, error: unknown) => void = console.error) => {
  const known = new Set<string>();
  return <Result>(title: string, act: () => Result): Result | undefined => {
    try {
      return act();
    } catch (error) {
      if (!known.has(title)) complain(title, error);
      known.add(title);
      return undefined;
    }
  };
};
