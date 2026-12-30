import type { Phase, ServerMessage } from './protocol.ts';

interface Member {
  name: string;
  bot: boolean;
  own: boolean;
  kills: number;
  /** выбыл из боя */
  out: boolean;
}

export interface RosterGroup {
  title: string;
  members: Member[];
}

export interface RosterTable {
  groups: RosterGroup[];
  /** бой уже идёт, убийства считаются */
  scored: boolean;
}

export type Roster = ReturnType<typeof createRoster>;

const compare = (a: Member, b: Member) =>
  Number(a.out) - Number(b.out) || b.kills - a.kills || Number(b.own) - Number(a.own) || a.name.localeCompare(b.name, 'ru');

/** Кто сейчас в игре вместе с игроком: в городе все, кто в городе, в бою его участники. nickname: ник самого игрока, сервер его в списке не присылает. */
export const createRoster = ({ battle, nickname }: { battle: boolean; nickname: () => string }) => {
  const members = new Map<number, Member>();
  let phase: Phase | null = null;

  const enter = (id: number, name: string, { bot = false, own = false, kills = 0 } = {}) => members.set(id, { name, bot, own, kills, out: false });
  const list = (bot: boolean) => [...members.values()].filter((member) => member.bot === bot).sort(compare);

  return {
    clear() {
      members.clear();
      phase = null;
    },
    receive(message: ServerMessage) {
      if (message.type === 'welcome') {
        this.clear();
        for (const { id, name, bot, kills } of message.people) enter(id, name, { bot, kills, own: id === message.id });
        if (!members.has(message.id)) enter(message.id, nickname() || `Игрок ${message.id}`, { own: true });
      } else if (message.type === 'joined') enter(message.id, message.name, { bot: message.bot });
      else if (message.type === 'left') members.delete(message.id);
      else if (message.type === 'round') phase = message.phase;
      else if (message.type === 'died' && message.by !== message.id && members.has(message.by)) members.get(message.by)!.kills++;
      else if (message.type === 'placed' && members.has(message.id)) Object.assign(members.get(message.id)!, { kills: message.kills, out: message.place > 1 });
    },
    /** Сколько людей вместе с самим игроком, без ботов. */
    get people() {
      return list(false).length;
    },
    table: (): RosterTable => ({
      scored: battle && phase !== null && phase !== 'gathering',
      groups: [{ title: battle ? 'Игроки' : 'В городе', members: list(false) }, { title: 'Боты', members: list(true) }].filter(({ members: { length } }) => length),
    }),
  };
};
