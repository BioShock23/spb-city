export interface Character {
  skill: number;
  boldness: number;
  greed: number;
  reaction: [from: number, to: number];
  pace: number;
  early: number;
  spacing: number;
}

type CharacterName = 'ordinary' | 'careful' | 'bold' | 'marksman' | 'runner';


/**
 * skill: меткость, boldness: лезет ли на рожон, greed: тянет ли к новым ящикам, reaction: секунды до первого выстрела,
 * pace: обычный шаг, early: за сколько секунд до нужного срока уходит к новому кругу, spacing: какую долю дальности оружия держит.
 */
export const CHARACTERS: Record<CharacterName, Character> = {
  ordinary: { skill: 1, boldness: 0.45, greed: 0.45, reaction: [0.7, 1.1], pace: 3.4, early: 14, spacing: 0.5 },
  careful: { skill: 0.95, boldness: 0.12, greed: 0.3, reaction: [0.8, 1.2], pace: 2.6, early: 28, spacing: 0.75 },
  bold: { skill: 0.85, boldness: 0.9, greed: 0.35, reaction: [0.5, 0.9], pace: 4.2, early: 6, spacing: 0.25 },
  marksman: { skill: 1.35, boldness: 0.3, greed: 0.4, reaction: [0.75, 1.15], pace: 2.8, early: 18, spacing: 0.85 },
  runner: { skill: 0.75, boldness: 0.6, greed: 0.9, reaction: [0.6, 1], pace: 5, early: 10, spacing: 0.35 },
};

const NAMES = Object.keys(CHARACTERS) as CharacterName[];
const SPREAD = 0x9e3779b1;

/** Характер зависит только от номера, поэтому бот не меняется, когда его берёт другой браузер. */
export const characterOf = (id: number) => {
  const mixed = Math.imul(id ^ (id >>> 3), SPREAD) >>> 0;
  return CHARACTERS[NAMES[Math.floor((mixed / 4294967296) * NAMES.length)]];
};
