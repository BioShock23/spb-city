import { test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { loadWeapon } from '../support/subjects/weapon.ts';
import { startRig } from '../support/weapon-rig.ts';

test('Start_StylesAndIcons_TextAsBefore', async () => {
  // Arrange
  // Act
  const { document, weapon } = await startRig();

  // Assert
  matchesGolden('weapon/weapon-texts', { style: document.head.innerHTML, page: document.body.innerHTML, icons: weapon.icons });
});

test('Start_Shaders_TextAsBefore', async () => {
  // Arrange
  const { game, gl: { context } } = await startRig();
  const { startWeapon } = await loadWeapon();
  const sources: string[] = [];
  (context as WebGL2RenderingContext).shaderSource = (shader: { source?: string }, source) => {
    shader.source = source;
    sources.push(source);
  };

  // Act
  startWeapon(game, { witness() {} });

  // Assert
  matchesGolden('weapon/weapon-shaders', sources.sort());
});
