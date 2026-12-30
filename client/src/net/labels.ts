import { project } from '../shared/project.ts';
import { switchClass, write } from '../shared/write.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Peer } from './peers.ts';

interface Label {
  name: string;
  distance: number;
  at: number[];
  health: number;
}

const LIMIT = 12;
const FAR = 200;
const FADE = 120;
const ABOVE: Record<string, number> = { car: 2.1, other: 2.05 };

const { hypot, max, min } = Math;

/** Ники над головами: видны и сквозь дома, чтобы проще найти друг друга. */
export const createLabels = (game: Pick<Game, 'player' | 'camera'>) => {
  const root = Object.assign(document.createElement('div'), { id: 'nicks' });
  const tags = Array.from({ length: LIMIT }, () => root.appendChild(Object.assign(document.createElement('span'), { innerHTML: '<b></b><i></i>' })));
  document.body.append(root);

  const place = (peer: Peer) => {
    const distance = hypot(peer.x - game.player.x, peer.y - game.player.y);
    if (!peer.name || distance > FAR) return null;
    const at = project(game.camera, [peer.x, peer.height + (ABOVE[peer.mode] ?? ABOVE.other) - (peer.lowered ?? 0), -peer.y]);
    return at && { name: peer.name, distance, at, health: peer.health };
  };

  return {
    show(peers: Peer[]) {
      const visible = (peers.map(place).filter(Boolean) as Label[]).sort((a, b) => a.distance - b.distance);
      tags.forEach((tag, i) => {
        const label = visible[i];
        write(tag, 'hidden', !label);
        if (!label) return;
        const [name, life] = tag.children as unknown as HTMLElement[];
        write(name, 'textContent', label.name);
        switchClass(tag, 'hurt', label.health > 0 && label.health < 100);
        switchClass(tag, 'dead', !label.health);
        life.style.setProperty('--left', `${label.health}%`);
        const [x, y] = label.at;
        tag.style.transform = `translate(${(x * innerWidth).toFixed(1)}px,${(y * innerHeight).toFixed(1)}px) translate(-50%,-100%) scale(${max(0.75, 1 - label.distance / 300).toFixed(2)})`;
        tag.style.opacity = min(1, max(0.35, 1 - (label.distance - 40) / FADE)).toFixed(2);
      });
    },
  };
};
