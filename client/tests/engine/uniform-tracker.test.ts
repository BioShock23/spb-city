// @ts-nocheck
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Matrix4, Texture, Vector3 } from 'three';
import { createUniformTracker } from '../../src/engine/page/render/draw-batching/uniform-tracker.ts';

const track = (value) => {
  const textures = new Map();
  const glProperties = {
    get: (texture) => textures.get(texture) ?? textures.set(texture, { __webglTexture: {}, __version: texture.version }).get(texture),
  };
  const tracker = createUniformTracker(glProperties, { off: 0 });
  const uniform = { value };
  tracker.trackUniform(uniform);
  tracker.refreshVersions();
  return { tracker, uniform, glProperties };
};

for (const [name, value] of [
  ['Number', 5],
  ['Vector', new Vector3(1, 2, 3)],
  ['Matrix', new Matrix4()],
  ['Texture', new Texture()],
  ['EmptyTexture', null],
])
  test(`RefreshVersions_${name}Unchanged_KeepsVersion`, () => {
    // Arrange
    const { tracker } = track(value);
    const before = tracker.version;

    // Act
    tracker.refreshVersions();

    // Assert
    assert.equal(tracker.version, before);
  });

for (const [name, value, change] of [
  ['Number', 5, (uniform) => (uniform.value = 6)],
  ['Vector', new Vector3(1, 2, 3), (uniform) => (uniform.value.z = 4)],
  ['Matrix', new Matrix4(), (uniform) => (uniform.value.elements[15] = 2)],
  ['Texture', new Texture(), (uniform, glProperties) => (glProperties.get(uniform.value).__webglTexture = {})],
])
  test(`RefreshVersions_${name}ChangedInPlace_RaisesVersion`, () => {
    // Arrange
    const { tracker, uniform, glProperties } = track(value);
    const before = tracker.version;
    change(uniform, glProperties);

    // Act
    tracker.refreshVersions();

    // Assert
    assert.equal(tracker.version, before + 1);
    assert.equal(tracker.trackedList[0].changedVersion, before + 1);
  });
