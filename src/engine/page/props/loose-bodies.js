import { groupIndexByKind, looseGroups, mannequinParts } from './loose-bodies/kit.js';
import { looseBodyTypes } from './loose-bodies/loose-body-types.js';

for (let i = 0; i < mannequinParts.length; i++) {
  looseBodyTypes['m' + i] = [mannequinParts[i][1], mannequinParts[i][2]];
}

looseGroups.forEach((group, i) => {
  if (group.kind >= 0) {
    groupIndexByKind[group.kind] = i;
  }
});
