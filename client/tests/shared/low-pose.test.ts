import assert from 'node:assert/strict';
import { test } from 'node:test';

import { aimPose } from '../../src/shared/aim-pose.ts';
import { lowPose } from '../../src/shared/low-pose.ts';
import type { Pose } from '../../src/engine/page/people/pose-library.ts';

const STANDING = aimPose({ phase: 0, pace: 0, pitch: 0, kick: 0 });
/** Куда на самом деле смотрит рука: её угол отсчитывается от корпуса. */
const armLift = ({ rightArm, torso }: Pose) => rightArm![0] - torso![0];

test('LowPose_Standing_IsLeftAsIs', () => {
  // Arrange
  // Act
  const pose = lowPose(STANDING, { crouched: 0, sliding: 0 });

  // Assert
  assert.equal(pose, STANDING);
});

for (const [name, amount] of [['Crouched', { crouched: 1 }], ['Sliding', { crouched: 1, sliding: 1 }]] as const)
  test(`LowPose_${name}_BendsKneesAndKeepsWeaponLevel`, () => {
    // Arrange
    // Act
    const pose = lowPose(STANDING, amount);

    // Assert
    assert.ok(Math.max(pose.leftKnee, pose.rightKnee) > 100);
    assert.ok(Math.abs(armLift(pose) - STANDING.rightArm[0]) < 1e-9);
  });

test('LowPose_CrouchWalking_MovesLegsInTurn', () => {
  // Arrange
  const legsAt = (phase: number) => lowPose(STANDING, { phase, pace: 2, crouched: 1 }).leftLeg[0];

  // Act
  const [ahead, behind] = [legsAt(Math.PI / 2), legsAt(-Math.PI / 2)];

  // Assert
  assert.ok(ahead - behind > 30);
});
