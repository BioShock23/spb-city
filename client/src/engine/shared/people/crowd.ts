export const pickAt = <T>(list: T[], t: number) => list[Math.floor(t * list.length) % list.length];
