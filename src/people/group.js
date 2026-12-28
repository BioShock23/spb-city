/** Без одного из компании остальные идут дальше сами по пути ведущего. */
export const breakGroup = (man, crowd) => {
  const leader = man.ld || man;
  const { r, i, s, sd, dir, tx, ty_ } = leader;
  const members = crowd.filter((other) => other === leader || other.ld === leader);
  for (const member of members) {
    if (member !== leader) Object.assign(member, { r, i, s, sd, dir, v0: leader.v0 || 1 });
    if (tx !== undefined) Object.assign(member, { tx, ty_ });
    Object.assign(member, { ld: null, mate: null, hn_: null, hnd: 0, hand: 0 });
  }
};
