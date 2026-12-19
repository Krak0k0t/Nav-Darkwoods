import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeArcheryKinematics,
  computeBipedAnklePitch,
  computeBiomeWingFlap,
  computeBreathingOffset,
  computeCameraRecoilImpulse,
  computeFacialExpressionPose,
  computeFencingKinematics,
  computeHandFingerPose,
  computeQuadrupedGait,
  computeSprintLeanAndCounterRoll,
  dampValue,
  stepRecoilDamping,
} from './kinematics';

test('computeBipedAnklePitch rolls opposite ankles during bipedal walk/run', () => {
  const stepA = computeBipedAnklePitch({
    stridePhase: Math.PI * 0.5,
    speedNorm: 1,
    isSwimming: false,
    isFlying: false,
    jumpProgress: 0,
    landSquash: 0,
    moving: true,
    swimCycle: 0,
  });
  assert.ok(stepA.leftFootPitch < 0, 'Left foot should dorsiflex on heel strike');
  assert.ok(stepA.rightFootPitch > 0, 'Right foot should plantarflex on push-off');
});

test('computeBipedAnklePitch extends toes during swimming and dorsiflexes on landing squash', () => {
  const swim = computeBipedAnklePitch({
    stridePhase: 0,
    speedNorm: 0.8,
    isSwimming: true,
    isFlying: false,
    jumpProgress: 0,
    landSquash: 0,
    moving: true,
    swimCycle: 0.4,
  });
  assert.ok(swim.leftFootPitch > 0.3 && swim.rightFootPitch > 0.25);

  const squash = computeBipedAnklePitch({
    stridePhase: 0,
    speedNorm: 0,
    isSwimming: false,
    isFlying: false,
    jumpProgress: 0,
    landSquash: 1,
    moving: false,
    swimCycle: 0,
  });
  assert.ok(squash.leftFootPitch < -0.25 && squash.rightFootPitch < -0.25);
});

test('computeBreathingOffset and computeBiomeWingFlap produce bounded organic values', () => {
  const breath = computeBreathingOffset(1.2, 0.5, 1.0);
  assert.ok(breath.chestScaleXZ > 0.95 && breath.chestScaleXZ < 1.05);
  assert.ok(breath.chestScaleY > 0.95 && breath.chestScaleY < 1.05);

  const flap = computeBiomeWingFlap(0.5, 0, true, false, true);
  assert.equal(flap.leftZ, -flap.rightZ);
  assert.equal(flap.leftSweepY, -flap.rightSweepY);
});

test('camera recoil impulse points away from impact and damps back toward zero', () => {
  const imp = computeCameraRecoilImpulse(3, 4, 1.0);
  assert.ok(Math.abs(imp.vx + 0.6) < 1e-6);
  assert.ok(Math.abs(imp.vz + 0.8) < 1e-6);

  let state = { x: 0, z: 0, vx: imp.vx * 8, vz: imp.vz * 8 };
  for (let i = 0; i < 60; i++) {
    state = stepRecoilDamping(state.x, state.z, state.vx, state.vz, 1 / 60);
  }
  assert.ok(Math.hypot(state.x, state.z) < 0.08, 'Spring-damper should settle near zero');
});

test('computeFencingKinematics alternates windup -> lunge follow-through and shield brace', () => {
  const windup = computeFencingKinematics(0, true, false, 0.34);
  const strike = computeFencingKinematics(0, false, true, 0.34);
  assert.ok(windup.rShoulderX < -1.0 && strike.rShoulderX > 0.8);
  assert.ok(windup.torsoYaw < 0 && strike.torsoYaw > 0);
  assert.ok(strike.lungeHipX > 0.2 && strike.lungeAnkleX < 0);
});

test('computeArcheryKinematics draws string backward and releases arrow on follow-through', () => {
  const draw = computeArcheryKinematics(true, false, 1.0);
  const loose = computeArcheryKinematics(false, true, 0);
  assert.ok(draw.stringZ < 0 && draw.arrowVisible === true);
  assert.ok(draw.headYaw < -0.3 && draw.torsoYaw > 0.4);
  assert.equal(loose.arrowVisible, false);
});

test('computeHandFingerPose, computeQuadrupedGait, and dampValue operate deterministically', () => {
  const bowPinch = computeHandFingerPose('bow_draw', 0, 1);
  const bowLoose = computeHandFingerPose('bow_release', 0, 0);
  assert.ok(bowPinch.rightCurl > 0.6 && bowLoose.rightCurl < 0.15);
  assert.ok(bowPinch.rightThumbOppose > bowLoose.rightThumbOppose);

  const gallop = computeQuadrupedGait(0.9, 1.0, false, false, 1.0);
  const paddle = computeQuadrupedGait(0.9, 1.0, true, false, 1.0);
  assert.ok(Math.abs(gallop.frontRightX) > 0.4);
  assert.ok(paddle.headPitch < -0.1);

  const damped = dampValue(0, 10, 12, 1 / 60);
  assert.ok(damped > 1 && damped < 4);
});

test('computeFacialExpressionPose, computeSprintLeanAndCounterRoll, and swim finger pose stay bounded', () => {
  const hitFace = computeFacialExpressionPose('hit_flash', 1.2, 0.3);
  const castFace = computeFacialExpressionPose('cast', 1.2, 0.3);
  assert.ok(hitFace.blinkAmount >= 0.7 && hitFace.browFurrow > 0.35);
  assert.ok(castFace.jawOpen >= 0.25);

  const sprintPose = computeSprintLeanAndCounterRoll(1.0, 0.9, Math.PI * 0.5);
  assert.ok(sprintPose.forwardPitch > 0.14);
  assert.ok(sprintPose.turnRoll < -0.1);
  assert.ok(sprintPose.pelvisCounterRoll > 0.04);

  const swimHands = computeHandFingerPose('swim', 0.4, 0);
  assert.ok(Math.abs(swimHands.rightCurl - swimHands.leftCurl) > 0.05);
});

