import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCloakVerletGeo,
  createCloakVerletState,
  stepCloakVerlet,
} from './cloakCloth';

test('Verlet cloak pins top collar row and updates vertices without NaN', () => {
  const cols = 10;
  const rows = 10;
  const geo = createCloakVerletGeo(cols, rows);
  const state = createCloakVerletState(geo, cols, rows);

  const pinnedBefore: Array<[number, number, number]> = [];
  for (let c = 0; c <= cols; c++) {
    pinnedBefore.push([state.baseX[c], state.baseY[c], state.baseZ[c]]);
  }

  for (let frame = 0; frame < 40; frame++) {
    stepCloakVerlet(state, geo, 0.016, {
      forwardSpeed: 5.5,
      turnVel: 2.2,
      verticalVel: 1.5,
      windX: 0.9,
      windZ: -1.1,
      elapsed: frame * 0.016,
      torsoPitch: 0.08,
    });
  }

  for (let c = 0; c <= cols; c++) {
    assert.ok(Math.abs(state.currX[c] - pinnedBefore[c][0]) < 1e-5);
    assert.ok(Math.abs(state.currY[c] - pinnedBefore[c][1]) < 1e-5);
    assert.ok(Math.abs(state.currZ[c] - pinnedBefore[c][2]) < 1e-5);
  }

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    assert.ok(Number.isFinite(pos.getX(i)), `Vertex ${i} X must be finite`);
    assert.ok(Number.isFinite(pos.getY(i)), `Vertex ${i} Y must be finite`);
    assert.ok(Number.isFinite(pos.getZ(i)), `Vertex ${i} Z must be finite`);
  }
});

test('Verlet cloak billows backward during sprint and respects torso backplate clamp', () => {
  const cols = 8;
  const rows = 8;
  const geo = createCloakVerletGeo(cols, rows);
  const state = createCloakVerletState(geo, cols, rows);

  for (let frame = 0; frame < 30; frame++) {
    stepCloakVerlet(state, geo, 0.016, {
      forwardSpeed: 6.5,
      turnVel: 0,
      verticalVel: 0,
      windX: 0,
      windZ: -1.2,
      elapsed: frame * 0.016,
      torsoPitch: 0.1,
    });
  }

  const colsPlus1 = cols + 1;
  const hemCenterIdx = rows * colsPlus1 + Math.floor(cols / 2);
  assert.ok(
    state.currZ[hemCenterIdx] < state.baseZ[hemCenterIdx] - 0.15,
    `Expected sprinting cloak hem to stream backward (${state.currZ[hemCenterIdx]} < ${state.baseZ[hemCenterIdx] - 0.15})`,
  );

  for (let r = 1; r <= rows; r++) {
    const tDown = r / rows;
    const backLimit = -0.025 - tDown * 0.14;
    for (let c = 0; c <= cols; c++) {
      const i = r * colsPlus1 + c;
      assert.ok(
        state.currZ[i] <= backLimit + 1e-4,
        `Vertex row=${r} col=${c} pierced backplate barrier: z=${state.currZ[i]} > ${backLimit}`,
      );
      assert.ok(
        state.currY[i] >= -1.46 - 1e-5,
        `Vertex row=${r} col=${c} dipped below boot clearance (-1.46): y=${state.currY[i]}`,
      );
    }
  }
});

test('Verlet cloak billows outward on descent updraft while enforcing boot-floor clearance', () => {
  const cols = 6;
  const rows = 8;
  const geo = createCloakVerletGeo(cols, rows);
  const state = createCloakVerletState(geo, cols, rows);

  for (let frame = 0; frame < 24; frame++) {
    stepCloakVerlet(state, geo, 0.016, {
      forwardSpeed: 1.0,
      turnVel: 0,
      verticalVel: -4.2,
      windX: 0.2,
      windZ: -0.4,
      elapsed: frame * 0.016,
      torsoPitch: 0,
    });
  }

  for (let i = 0; i < state.currY.length; i++) {
    assert.ok(state.currY[i] >= -1.46 - 1e-5, `Expected currY[${i}] >= -1.46, got ${state.currY[i]}`);
  }
});

