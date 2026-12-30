import type { Walker } from '../engine/page/people/walkers/kit.ts';

/** Без одного из компании остальные идут дальше сами по пути ведущего. */
export const breakGroup = (man: Walker, crowd: Walker[]) => {
  const leader = man.leader || man;
  const { r, segmentIndex: i, segmentDistance: s, side: sd, dir, targetX: tx, targetY: ty_ } = leader;
  const members = crowd.filter((other) => other === leader || other.leader === leader);
  for (const member of members) {
    if (member !== leader)
      Object.assign(member, { r, segmentIndex: i, segmentDistance: s, side: sd, dir, walkSpeed: leader.walkSpeed || 1 });
    if (tx !== undefined) Object.assign(member, { targetX: tx, targetY: ty_ });
    Object.assign(member, { leader: null, mate: null, handCompanion: null, handSide: 0, hand: 0 });
  }
};
