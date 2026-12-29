const LIMIT = 12;
const FAR = 200;
const FADE = 120;
const ABOVE = { car: 2.1, other: 2.05 };

const { hypot, max, min } = Math;

/** Точка экрана над местом в городе или null, если оно за спиной. */
export const project = ({ matrixWorld: { elements: e }, projectionMatrix: { elements: p } }, [x, y, z]) => {
  const d = [x - e[12], y - e[13], z - e[14]];
  const along = (i) => d[0] * e[i] + d[1] * e[i + 1] + d[2] * e[i + 2];
  const depth = -along(8);
  if (depth < 0.5) return null;
  return [0.5 + (along(0) * p[0]) / depth / 2, 0.5 - (along(4) * p[5]) / depth / 2];
};

/** Ники над головами: видны и сквозь дома, чтобы проще найти друг друга. */
export const createLabels = (game) => {
  const root = Object.assign(document.createElement('div'), { id: 'nicks' });
  const tags = Array.from({ length: LIMIT }, () => root.appendChild(Object.assign(document.createElement('span'), { innerHTML: '<b></b><i></i>' })));
  document.body.append(root);

  const place = (peer) => {
    const distance = hypot(peer.x - game.pl.x, peer.y - game.pl.y);
    if (!peer.name || distance > FAR) return null;
    const at = project(game.cam, [peer.x, peer.height + (ABOVE[peer.mode] ?? ABOVE.other), -peer.y]);
    return at && { name: peer.name, distance, at, health: peer.health };
  };

  return {
    show(peers) {
      const visible = peers.map(place).filter(Boolean).sort((a, b) => a.distance - b.distance);
      tags.forEach((tag, i) => {
        const label = visible[i];
        tag.hidden = !label;
        if (!label) return;
        const [name, life] = tag.children;
        if (name.textContent !== label.name) name.textContent = label.name;
        tag.classList.toggle('hurt', label.health > 0 && label.health < 100);
        tag.classList.toggle('dead', !label.health);
        life.style.setProperty('--left', `${label.health}%`);
        const [x, y] = label.at;
        tag.style.transform = `translate(${(x * innerWidth).toFixed(1)}px,${(y * innerHeight).toFixed(1)}px) translate(-50%,-100%) scale(${max(0.75, 1 - label.distance / 300).toFixed(2)})`;
        tag.style.opacity = min(1, max(0.35, 1 - (label.distance - 40) / FADE)).toFixed(2);
      });
    },
  };
};
