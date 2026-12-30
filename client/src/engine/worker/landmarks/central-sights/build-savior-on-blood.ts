import { addApses } from './build-savior-on-blood/apses.ts';
import { addBellTower } from './build-savior-on-blood/bell-tower.ts';
import { placeAt } from './build-savior-on-blood/brick-decor.ts';
import { addCentralTent } from './build-savior-on-blood/central-tent.ts';
import { addCornerDomes } from './build-savior-on-blood/corner-domes.ts';
import { addMainBody } from './build-savior-on-blood/main-body.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** Спас на Крови: кокошники, шатёр, купола, колокольня */
export function buildSaviorOnBlood(builder: MeshBuilder) {
  placeAt(builder, 0, 0);
  addMainBody(builder);
  addApses(builder);
  addCentralTent(builder);
  addCornerDomes(builder);
  addBellTower(builder);
  builder.solid(1, 0, 52, 33).round(-24, 0, 8);
  return builder;
}
