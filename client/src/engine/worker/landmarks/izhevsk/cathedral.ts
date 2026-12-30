import { CATHEDRAL } from '../../../shared/city/izhevsk-square.ts';
import { addFlatPolygon, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { addKokoshnik, domeGold, octagonOptions } from '../central-sights/build-savior-on-blood/brick-decor.ts';
import { addWindow, archOutline } from '../facade-kit/kit.ts';
import { SUNK, standAt } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

const BRICK = [116, 46, 36];
const DARK_BRICK = [92, 36, 30];
const WHITE = [240, 236, 226];
const SILVER = [152, 160, 170];
const STONE = [178, 160, 128];
const SHADE = [34, 24, 22];
const BRICKWORK = 27;

/** От середины грани до середины восьмигранника короче, чем до угла. */
const CORNER = 1 / Math.cos(Math.PI / 8);

const GALLERY = { reach: 21, floor: 1.9, top: 10.4 };
const TIER = { reach: 16.2, top: 18.6 };
const ARMS = { reach: 17.6, width: 12.6, top: 21.6 };
const DOMES = { reach: 12, radius: 3.5, top: 29 };
const BELFRIES = { reach: 13.2, radius: 2.7, top: 31 };
const DRUM = { reach: 8.2, top: 38 };

/** Середина в точке x, z собора; z смотрит в сторону угла. */
const goTo = (mesh: MeshBuilder, x: number, z: number, degrees: number) => {
  standAt(mesh, CATHEDRAL);
  const [px, pz] = mesh.w(x, z) as [number, number];
  return mesh.at(px, -pz, CATHEDRAL.turn + degrees);
};

const octagon = (mesh: MeshBuilder, y: number, profile: [reach: number, height: number][], material: number, color: number[]) =>
  mesh.lathe(0, y, 0, profile.map(([reach, height]) => [reach * CORNER, height]), material, color, octagonOptions);

const kokoshnik = { rim: WHITE, fillColor: BRICK, innerColor: null, roof: SILVER, segments: 8 };

const addArchedWindow = (mesh: MeshBuilder, x: number, y: number, width: number, height: number, wall: number) =>
  addWindow(mesh, x, y, width, height, wall, { r: width / 2, frameColor: WHITE, frameWidth: 0.28, depth: 0.16, uv: [2, 4] });

/** Гранёный шатёр: серебристые скаты, золотые рёбра, на макушке луковица с крестом. */
const addTent = (mesh: MeshBuilder, y: number, reach: number, height: number, onion: number) => {
  const neck = onion * 0.42;
  octagon(mesh, y, [[reach, 0], [neck, height]], 15, SILVER);
  for (let i = 0; i < 8; i++) {
    const angle = Math.PI / 8 + (i * Math.PI) / 4;
    const [bottom, top] = [reach * CORNER, neck * CORNER];
    mesh.bar(Math.cos(angle) * bottom, y, Math.sin(angle) * bottom, Math.cos(angle) * top, y + height, Math.sin(angle) * top, onion * 0.1, 11, domeGold, onion * 0.07);
  }
  mesh.lathe(0, y + height, 0, [[neck * 1.5, 0], [neck * 1.9, neck * 0.7], [neck * 1.2, neck * 1.4], [neck, neck * 3]], 11, domeGold, { segments: 12 });
  mesh.onion(0, y + height + neck * 2.8, 0, onion, onion * 2.7, 11, domeGold, { segments: 16 });
};

/** Крытая галерея вокруг собора: арки на пузатых белых столбах. */
const addGallery = (mesh: MeshBuilder) => {
  const { reach, floor, top } = GALLERY;
  goTo(mesh, 0, 0, 0);
  octagon(mesh, -SUNK, [[reach + 0.5, 0], [reach + 0.5, SUNK + floor], [reach, SUNK + floor]], 2, STONE);
  octagon(mesh, floor, [[reach, 0], [reach, top - floor]], BRICKWORK, BRICK);
  octagon(mesh, top - 0.9, [[reach + 0.1, 0], [reach + 0.35, 0.25], [reach + 0.35, 0.5], [reach + 0.8, 0.9], [TIER.reach, 2.7]], 15, SILVER);
  for (let face = 0; face < 8; face++) {
    goTo(mesh, 0, 0, face * 45).solid(0, reach - 0.4, reach * 0.83, 1);
    const wall = reach + 0.02;
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 4;
      addFlatPolygon(mesh, archOutline(x, floor + 0.9, 3.1, 5, 1.55), wall, SHADE);
      addKokoshnik(mesh, x, floor + 5.7, 3.8, 1.5, wall, 0.12, { ...kokoshnik, fillColor: DARK_BRICK });
    }
    for (let i = 0; i <= 4; i++)
      mesh.lathe((i - 2) * 4, floor + 0.5, wall + 0.1, [[0.62, 0], [0.62, 0.5], [0.34, 0.8], [0.6, 1.7], [0.34, 2.7], [0.62, 3], [0.62, 3.7]], 15, WHITE, { segments: 8 });
    addWallSlab(mesh, 0, floor, 17.2, 0.9, reach, reach + 0.12, DARK_BRICK, BRICKWORK);
    addWallSlab(mesh, 0, top - 1.6, 17.4, 0.3, reach, reach + 0.25, WHITE);
    if (face % 2) {
      for (let i = 0; i < 6; i++) mesh.box(0, -SUNK, reach + 0.5 + (i + 1) * 0.35, 10 + i * 0.5, SUNK + floor - (i + 1) * 0.27, (i + 1) * 0.7, 2, STONE);
      mesh.solid(0, reach + 2.6, 12.5, 4.2);
    }
    // малые шатры на углах галереи
    goTo(mesh, 0, 0, face * 45 + 22.5);
    mesh.lathe(0, top + 0.4, reach * CORNER - 2, [[1.7, 0], [1.5, 0.5], [0.12, 6.4]], 15, SILVER, { segments: 8, flat: 1 });
    mesh.bar(0, top + 6.6, reach * CORNER - 2, 0, top + 7.4, reach * CORNER - 2, 0.12, 11, domeGold);
    mesh.cross(0, top + 7.4, reach * CORNER - 2, 0.8);
  }
};

const addSecondTier = (mesh: MeshBuilder) => {
  const { reach, top } = TIER;
  goTo(mesh, 0, 0, 0);
  octagon(mesh, GALLERY.top, [[reach, 0], [reach, top - GALLERY.top]], BRICKWORK, BRICK);
  octagon(mesh, top - 0.4, [[reach + 0.1, 0], [reach + 0.5, 0.4], [DRUM.reach, 3.4]], 15, SILVER);
  for (let face = 1; face < 8; face += 2) {
    goTo(mesh, 0, 0, face * 45);
    for (const x of [-4.4, 0, 4.4]) addArchedWindow(mesh, x, GALLERY.top + 3, 1.3, 3, reach);
    addWallSlab(mesh, 0, GALLERY.top + 2, 13.3, 0.4, reach, reach + 0.25, WHITE);
    addWallSlab(mesh, 0, top - 1, 13.4, 0.3, reach, reach + 0.3, WHITE);
  }
};

/** Четыре рукава креста, над каждым золотая глава на резном барабане. */
const addArm = (mesh: MeshBuilder, degrees: number) => {
  const { reach, width, top } = ARMS;
  goTo(mesh, 0, 0, degrees).box(0, GALLERY.top, reach / 2, width, top - GALLERY.top, reach, BRICKWORK, BRICK);
  for (const x of [-3.1, 0, 3.1]) {
    addArchedWindow(mesh, x, GALLERY.top + 3, 2, 4.4, reach);
    addKokoshnik(mesh, x, GALLERY.top + 7.8, 3, 1.5, reach, 0.14, kokoshnik);
  }
  for (const x of [-4.8, -1.55, 1.55, 4.8]) mesh.lathe(x, GALLERY.top + 2.6, reach + 0.12, [[0.36, 0], [0.24, 0.5], [0.36, 1.7], [0.24, 2.9], [0.36, 4.2], [0.36, 5]], 15, WHITE, { segments: 6 });
  addWallSlab(mesh, 0, GALLERY.top + 2, width + 0.2, 0.4, reach, reach + 0.3, WHITE);
  addWallSlab(mesh, 0, top - 0.6, width + 0.5, 0.5, reach, reach + 0.4, WHITE);
  for (const side of [0, 90, 180, 270]) {
    goTo(mesh, ...along(degrees, DOMES.reach), degrees + side);
    for (const x of [-3.6, 0, 3.6]) addKokoshnik(mesh, x, top, 3.5, 2, 5, 0.3, kokoshnik);
  }

  goTo(mesh, ...along(degrees, DOMES.reach), degrees);
  const { radius } = DOMES;
  mesh.lathe(0, top, 0, [[7, 0], [radius + 0.4, 2.2]], 15, SILVER, { segments: 16 });
  mesh.lathe(0, top + 1.8, 0, [[radius, 0], [radius, DOMES.top - top - 1.8]], BRICKWORK, BRICK, { segments: 20 });
  mesh.lathe(0, DOMES.top - 0.9, 0, [[radius + 0.1, 0], [radius + 0.45, 0.4], [radius + 0.45, 0.9], [radius, 1.1]], 15, WHITE, { segments: 20 });
  for (let i = 0; i < 10; i++) {
    goTo(mesh, ...along(degrees, DOMES.reach), degrees + i * 36);
    addArchedWindow(mesh, 0, top + 2.6, 0.95, 3.1, radius);
    goTo(mesh, ...along(degrees, DOMES.reach), degrees + i * 36 + 18);
    mesh.lathe(0, top + 2.2, radius + 0.1, [[0.3, 0], [0.18, 0.6], [0.3, 1.5], [0.18, 2.6], [0.32, 3.8], [0.32, 4.4]], 15, WHITE, { segments: 6 });
  }
  goTo(mesh, ...along(degrees, DOMES.reach), degrees).onion(0, DOMES.top, 0, 4.2, 8.4, 11, domeGold, { segments: 24 });
};

const along = (degrees: number, distance: number): [number, number] => [Math.sin((degrees * Math.PI) / 180) * distance, Math.cos((degrees * Math.PI) / 180) * distance];

/** Звонницы между рукавами: стройная башня, проёмы для колоколов и свой шатёр. */
const addBelfry = (mesh: MeshBuilder, degrees: number) => {
  const { radius, top } = BELFRIES;
  const [x, z] = along(degrees, BELFRIES.reach);
  goTo(mesh, x, z, degrees);
  octagon(mesh, GALLERY.top, [[radius + 0.6, 0], [radius + 0.6, 10], [radius + 0.9, 10.4], [radius, 11], [radius, 14.6], [radius + 0.45, 15], [radius, 15.3], [radius, top - GALLERY.top]], BRICKWORK, BRICK);
  octagon(mesh, top - 0.3, [[radius + 0.1, 0], [radius + 0.5, 0.3], [radius + 0.2, 0.6]], 15, WHITE);
  addTent(mesh, top + 0.2, radius, 10.5, 1.15);
  for (let face = 0; face < 8; face++) {
    goTo(mesh, x, z, degrees + face * 45);
    addFlatPolygon(mesh, archOutline(0, top - 4.6, 1.3, 3.4, 0.65), radius + 0.03, SHADE);
    addArchedWindow(mesh, 0, GALLERY.top + 5.6, 0.8, 3, radius + 0.6);
    addKokoshnik(mesh, 0, top + 0.2, 2, 2.2, radius - 0.1, 0.2, kokoshnik);
  }
};

const addCentralTent = (mesh: MeshBuilder) => {
  const { reach, top } = DRUM;
  goTo(mesh, 0, 0, 0);
  octagon(mesh, TIER.top, [[reach + 0.8, 0], [reach + 0.8, 5.4], [reach + 1.1, 5.8], [reach, 6.6], [reach, top - TIER.top]], BRICKWORK, BRICK);
  octagon(mesh, top - 0.8, [[reach + 0.1, 0], [reach + 0.8, 0.5], [reach + 0.8, 1], [reach - 2, 2.2]], 15, WHITE);
  addTent(mesh, top + 0.6, reach - 2, 18, 2.25);
  for (let face = 0; face < 8; face++) {
    goTo(mesh, 0, 0, face * 45);
    addArchedWindow(mesh, 0, TIER.top + 8, 1.9, 6.4, reach);
    for (const x of [-2.2, 2.2]) for (let y = 0; y < 5; y++) addWallSlab(mesh, x, TIER.top + 8 + y * 1.3, 0.9, 0.65, reach, reach + 0.25, WHITE);
    addKokoshnik(mesh, 0, top - 3, 4.6, 1.9, reach, 0.3, kokoshnik);
    for (const x of [-1.75, 1.75]) addKokoshnik(mesh, x, top + 0.2, 3.2, 3, reach - 0.3, 0.35, { ...kokoshnik, fillColor: SILVER });
    addKokoshnik(mesh, 0, top + 2.6, 2.6, 2.6, reach - 1.6, 0.35, { ...kokoshnik, fillColor: SILVER });
  }
};

/** Свято-Михайловский собор: красный кирпич, восьмигранная галерея, четыре золотые главы, четыре звонницы и шатёр в 67 метров. */
export function addCathedral(mesh: MeshBuilder) {
  addGallery(mesh);
  addSecondTier(mesh);
  for (const degrees of [0, 90, 180, 270]) {
    addArm(mesh, degrees);
    addBelfry(mesh, degrees + 45);
  }
  addCentralTent(mesh);
  standAt(mesh, CATHEDRAL);
}
