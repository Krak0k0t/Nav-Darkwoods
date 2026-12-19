import * as THREE from 'three';

export interface CloakVerletState {
  cols: number;
  rows: number;
  colsPlus1: number;
  count: number;
  currX: Float32Array;
  currY: Float32Array;
  currZ: Float32Array;
  prevX: Float32Array;
  prevY: Float32Array;
  prevZ: Float32Array;
  baseX: Float32Array;
  baseY: Float32Array;
  baseZ: Float32Array;
  restH: Float32Array;
  restV: Float32Array;
  restD1: Float32Array;
  restD2: Float32Array;
  restHSq: Float32Array;
  restVSq: Float32Array;
  restD1Sq: Float32Array;
  restD2Sq: Float32Array;
  sinUScratch: Float32Array;
  cosUScratch: Float32Array;
}

export interface CloakStepParams {
  forwardSpeed: number;
  turnVel: number;
  verticalVel: number;
  windX: number;
  windZ: number;
  elapsed: number;
  torsoPitch: number;
}

/**
 * Создаёт подразделённую BufferGeometry плаща героя для Verlet-симуляции ткани.
 */
export function createCloakVerletGeo(cols = 10, rows = 10): THREE.BufferGeometry {
  const topW = 0.66;
  const botW = 1.04;
  const height = 1.42;
  const geo = new THREE.PlaneGeometry(1, 1, cols, rows);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    const tDown = 1 - v;
    const w = topW + (botW - topW) * Math.pow(tDown, 0.85);
    const x = (u - 0.5) * w;
    const y = -tDown * height;
    const pleatAmp = 0.015 + tDown * 0.055;
    const pleats = Math.sin((u - 0.5) * Math.PI * 5.0) * pleatAmp;
    const curveBack =
      -Math.pow(tDown, 1.35) * 0.24 -
      Math.pow(Math.abs(u - 0.5) * 2, 2) * 0.08 * (1 - tDown * 0.5);
    pos.setXYZ(i, x, y, pleats + curveBack);
  }
  geo.computeVertexNormals();
  geo.computeTangents();
  return geo;
}

/**
 * Инициализирует массивы позиций и структурных/сдвиговых связей для Verlet-ткани плаща.
 */
export function createCloakVerletState(
  geo: THREE.BufferGeometry,
  cols = 10,
  rows = 10,
): CloakVerletState {
  const pos = geo.attributes.position;
  const colsPlus1 = cols + 1;
  const count = pos.count;

  const currX = new Float32Array(count);
  const currY = new Float32Array(count);
  const currZ = new Float32Array(count);
  const prevX = new Float32Array(count);
  const prevY = new Float32Array(count);
  const prevZ = new Float32Array(count);
  const baseX = new Float32Array(count);
  const baseY = new Float32Array(count);
  const baseZ = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    currX[i] = x;
    currY[i] = y;
    currZ[i] = z;
    prevX[i] = x;
    prevY[i] = y;
    prevZ[i] = z;
    baseX[i] = x;
    baseY[i] = y;
    baseZ[i] = z;
  }

  const dist = (a: number, b: number) => {
    const dx = baseX[b] - baseX[a];
    const dy = baseY[b] - baseY[a];
    const dz = baseZ[b] - baseZ[a];
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  };

  const restH = new Float32Array(count);
  const restV = new Float32Array(count);
  const restD1 = new Float32Array(count);
  const restD2 = new Float32Array(count);

  const restHSq = new Float32Array(count);
  const restVSq = new Float32Array(count);
  const restD1Sq = new Float32Array(count);
  const restD2Sq = new Float32Array(count);

  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const i = r * colsPlus1 + c;
      if (c < cols) {
        const d = dist(i, i + 1);
        restH[i] = d;
        restHSq[i] = d * d;
      }
      if (r < rows) {
        const d = dist(i, i + colsPlus1);
        restV[i] = d;
        restVSq[i] = d * d;
      }
      if (c < cols && r < rows) {
        const d1 = dist(i, i + colsPlus1 + 1);
        const d2 = dist(i + 1, i + colsPlus1);
        restD1[i] = d1;
        restD1Sq[i] = d1 * d1;
        restD2[i + 1] = d2;
        restD2Sq[i + 1] = d2 * d2;
      }
    }
  }

  return {
    cols,
    rows,
    colsPlus1,
    count,
    currX,
    currY,
    currZ,
    prevX,
    prevY,
    prevZ,
    baseX,
    baseY,
    baseZ,
    restH,
    restV,
    restD1,
    restD2,
    restHSq,
    restVSq,
    restD1Sq,
    restD2Sq,
    sinUScratch: new Float32Array(colsPlus1),
    cosUScratch: new Float32Array(colsPlus1),
  };
}

/**
 * Выполняет шаг Verlet-симуляции плаща в локальных координатах с нулевыми аллокациями в кадре.
 */
export function stepCloakVerlet(
  state: CloakVerletState,
  geo: THREE.BufferGeometry,
  dt: number,
  params: CloakStepParams,
): void {
  const safeDt = Math.max(0.002, Math.min(0.035, dt));
  const dtSq = safeDt * safeDt;
  // Кадронезависимое затухание для 30/60/120 Гц
  const damping = Math.pow(0.91, safeDt * 60);
  const { cols, rows, colsPlus1 } = state;

  const descentUpdraft = Math.max(0, -params.verticalVel) * 0.68;
  const gravY = -9.6 * Math.cos(params.torsoPitch) - Math.min(4.5, params.verticalVel * 0.65) + descentUpdraft;
  const dragZ = -1.3 - Math.min(13.5, Math.abs(params.forwardSpeed) * 1.45);
  const gravZ = -9.6 * Math.sin(params.torsoPitch) * 0.45 + dragZ - descentUpdraft * 0.35;

  const elapsedPhase = params.elapsed * 5.8;
  const sinU = state.sinUScratch;
  const cosU = state.cosUScratch;
  for (let c = 0; c <= cols; c++) {
    const arg = elapsedPhase + (c / cols - 0.5) * 4.5;
    sinU[c] = Math.sin(arg);
    cosU[c] = Math.cos(arg);
  }

  const invCols = 1 / cols;
  const invRows = 1 / rows;
  const absFwdSpeed = Math.abs(params.forwardSpeed);
  const absTurnVel = Math.abs(params.turnVel);
  const absVertVel = Math.abs(params.verticalVel);
  const flareBias = Math.min(1.75, absTurnVel * 0.35 + absVertVel * 0.22);
  const gustAmp = 0.95 + absFwdSpeed * 0.28;
  const gustTimeBase = params.elapsed * 4.2;

  const { currX, currY, currZ, prevX, prevY, prevZ, baseX, baseY, baseZ, restHSq, restVSq, restD1Sq, restD2Sq } = state;

  // Верхний закреплённый ряд (r === 0)
  for (let c = 0; c <= cols; c++) {
    currX[c] = baseX[c];
    currY[c] = baseY[c];
    currZ[c] = baseZ[c];
    prevX[c] = baseX[c];
    prevY[c] = baseY[c];
    prevZ[c] = baseZ[c];
  }

  for (let r = 1; r <= rows; r++) {
    const tDown = r * invRows;
    const rowGust = Math.sin(gustTimeBase + tDown * 3.8) * gustAmp;
    const turnSwingX = -params.turnVel * (1.3 + tDown * 2.8);
    const rowOff = r * colsPlus1;
    const rowB = tDown * 4.2;
    const sinRowB = Math.sin(rowB);
    const cosRowB = Math.cos(rowB);
    const flutterAmp = 0.78 + tDown * 1.15;
    const ay = gravY + descentUpdraft * tDown * 0.4;
    const windColX = params.windX * (0.6 + tDown);
    const windColZ = gravZ + params.windZ * (0.6 + tDown);
    const flareScale = flareBias * (1.2 + tDown * 1.8);

    for (let c = 0; c <= cols; c++) {
      const i = rowOff + c;
      const uNorm = c * invCols - 0.5;
      const waveFlutter = (sinU[c] * cosRowB - cosU[c] * sinRowB) * flutterAmp;

      const cx = currX[i];
      const cy = currY[i];
      const cz = currZ[i];
      const vx = (cx - prevX[i]) * damping;
      const vy = (cy - prevY[i]) * damping;
      const vz = (cz - prevZ[i]) * damping;

      prevX[i] = cx;
      prevY[i] = cy;
      prevZ[i] = cz;

      const ax = turnSwingX + uNorm * flareScale + windColX + waveFlutter * 0.35;
      const az = windColZ - (rowGust + waveFlutter) * 0.68;

      currX[i] = cx + vx + ax * dtSq;
      currY[i] = cy + vy + ay * dtSq;
      currZ[i] = cz + vz + az * dtSq;
    }
  }

  // 3 итерации структурных/сдвиговых ограничений + сферический барьер плеч и ограничение по полу
  for (let iter = 0; iter < 3; iter++) {
    // Ряд r === 0: только связи вниз к ряду 1 (верхний ряд закреплён)
    for (let c = 0; c <= cols; c++) {
      const ibV = c + colsPlus1;
      const rVSq = restVSq[c];
      if (rVSq > 0) {
        const dx = currX[ibV] - currX[c];
        const dy = currY[ibV] - currY[c];
        const dz = currZ[ibV] - currZ[c];
        const distSq = dx * dx + dy * dy + dz * dz;
        const diff = ((distSq - rVSq) / (distSq + rVSq)) * 0.96;
        currX[ibV] -= dx * diff;
        currY[ibV] -= dy * diff;
        currZ[ibV] -= dz * diff;
      }
      if (c < cols) {
        const ibD1 = ibV + 1;
        const rD1Sq = restD1Sq[c];
        if (rD1Sq > 0) {
          const dx = currX[ibD1] - currX[c];
          const dy = currY[ibD1] - currY[c];
          const dz = currZ[ibD1] - currZ[c];
          const distSq = dx * dx + dy * dy + dz * dz;
          const diff = ((distSq - rD1Sq) / (distSq + rD1Sq)) * 0.55;
          currX[ibD1] -= dx * diff;
          currY[ibD1] -= dy * diff;
          currZ[ibD1] -= dz * diff;
        }
        const iaD2 = c + 1;
        const rD2Sq = restD2Sq[iaD2];
        if (rD2Sq > 0) {
          const dx = currX[ibV] - currX[iaD2];
          const dy = currY[ibV] - currY[iaD2];
          const dz = currZ[ibV] - currZ[iaD2];
          const distSq = dx * dx + dy * dy + dz * dz;
          const diff = ((distSq - rD2Sq) / (distSq + rD2Sq)) * 0.55;
          currX[ibV] -= dx * diff;
          currY[ibV] -= dy * diff;
          currZ[ibV] -= dz * diff;
        }
      }
    }

    // Незакреплённые ряды r >= 1: симметричные сдвиги без ветвления pinA/pinB
    for (let r = 1; r <= rows; r++) {
      const rowOff = r * colsPlus1;
      const hasNextRow = r < rows;
      for (let c = 0; c <= cols; c++) {
        const i = rowOff + c;
        if (c < cols) {
          const j = i + 1;
          const rHSq = restHSq[i];
          if (rHSq > 0) {
            const dx = currX[j] - currX[i];
            const dy = currY[j] - currY[i];
            const dz = currZ[j] - currZ[i];
            const distSq = dx * dx + dy * dy + dz * dz;
            const half = ((distSq - rHSq) / (distSq + rHSq)) * 0.46;
            currX[i] += dx * half;
            currY[i] += dy * half;
            currZ[i] += dz * half;
            currX[j] -= dx * half;
            currY[j] -= dy * half;
            currZ[j] -= dz * half;
          }
        }
        if (hasNextRow) {
          const down = i + colsPlus1;
          const rVSq = restVSq[i];
          if (rVSq > 0) {
            const dx = currX[down] - currX[i];
            const dy = currY[down] - currY[i];
            const dz = currZ[down] - currZ[i];
            const distSq = dx * dx + dy * dy + dz * dz;
            const half = ((distSq - rVSq) / (distSq + rVSq)) * 0.48;
            currX[i] += dx * half;
            currY[i] += dy * half;
            currZ[i] += dz * half;
            currX[down] -= dx * half;
            currY[down] -= dy * half;
            currZ[down] -= dz * half;
          }
          if (c < cols) {
            const downR = down + 1;
            const rD1Sq = restD1Sq[i];
            if (rD1Sq > 0) {
              const dx = currX[downR] - currX[i];
              const dy = currY[downR] - currY[i];
              const dz = currZ[downR] - currZ[i];
              const distSq = dx * dx + dy * dy + dz * dz;
              const half = ((distSq - rD1Sq) / (distSq + rD1Sq)) * 0.275;
              currX[i] += dx * half;
              currY[i] += dy * half;
              currZ[i] += dz * half;
              currX[downR] -= dx * half;
              currY[downR] -= dy * half;
              currZ[downR] -= dz * half;
            }
            const right = i + 1;
            const rD2Sq = restD2Sq[right];
            if (rD2Sq > 0) {
              const dx = currX[down] - currX[right];
              const dy = currY[down] - currY[right];
              const dz = currZ[down] - currZ[right];
              const distSq = dx * dx + dy * dy + dz * dz;
              const half = ((distSq - rD2Sq) / (distSq + rD2Sq)) * 0.275;
              currX[right] += dx * half;
              currY[right] += dy * half;
              currZ[right] += dz * half;
              currX[down] -= dx * half;
              currY[down] -= dy * half;
              currZ[down] -= dz * half;
            }
          }
        }
      }
    }

    for (let r = 1; r <= rows; r++) {
      const tDown = r / rows;
      const backLimit = -0.025 - tDown * 0.14;
      for (let c = 0; c <= cols; c++) {
        const i = r * colsPlus1 + c;
        if (r <= 3) {
          // Мягкое обтекание лопаток и пояса без провала внутрь туловища
          const sx = state.currX[i] * 0.85;
          const sy = (state.currY[i] + 0.24) * 0.72;
          const sz = state.currZ[i] - 0.12;
          const sDistSq = sx * sx + sy * sy + sz * sz;
          const minShoulderR = 0.25;
          if (sDistSq > 1e-8 && sDistSq < 0.0625) {
            const sDist = Math.sqrt(sDistSq);
            const push = (minShoulderR - sDist) / sDist;
            state.currX[i] += state.currX[i] * push * 0.35;
            state.currZ[i] += sz * push * 0.75;
          }
        }
        if (state.currZ[i] > backLimit) {
          state.currZ[i] = backLimit;
        }
        if (state.currY[i] < -1.46) {
          state.currY[i] = -1.46;
        }
      }
    }
  }

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const arr = pos.array as Float32Array;
  for (let i = 0; i < state.count; i++) {
    const o = i * 3;
    arr[o] = state.currX[i];
    arr[o + 1] = state.currY[i];
    arr[o + 2] = state.currZ[i];
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}
