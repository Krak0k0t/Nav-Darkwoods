export interface DeviceClassification {
  deviceType: 'mobile' | 'desktop';
  isMobile: boolean;
  isLandscape: boolean;
  isShortLandscape: boolean;
}

/**
 * Classifies viewport & input capabilities into Desktop vs Mobile UI modes.
 * Covers both touch phones/tablets (< 1024px) and narrow/short landscape mobile viewports
 * (e.g. 844x390 or 850x460) so desktop-only wide panels never crush mobile screens.
 */
export function classifyDeviceViewport(
  width: number,
  height: number,
  hasTouch: boolean,
  isCoarsePointer: boolean,
): DeviceClassification {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const isLandscape = safeW > safeH;
  const isShortLandscape = isLandscape && safeH < 560 && safeW < 1024;
  const isMobile =
    safeW < 1024 && (hasTouch || isCoarsePointer || safeW < 768 || safeH < 560);

  return {
    deviceType: isMobile ? 'mobile' : 'desktop',
    isMobile,
    isLandscape,
    isShortLandscape,
  };
}

export interface RadialItemOffset {
  dx: number;
  dy: number;
}

/**
 * Computes anchored pixel offsets for radial wheel nodes fanning along an arc
 * [startDeg..endDeg] (in standard screen coordinates where -90 is straight up,
 * -180 is straight left).
 */
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function computeRadialWheelPositions(
  count: number,
  radiusPx: number,
  startDeg = -185,
  endDeg = -80,
): RadialItemOffset[] {
  if (count <= 0) return [];
  if (count === 1) {
    const midRad = (startDeg + endDeg) * 0.5 * DEG_TO_RAD;
    return [
      {
        dx: Math.round(Math.cos(midRad) * radiusPx),
        dy: Math.round(Math.sin(midRad) * radiusPx),
      },
    ];
  }
  const out: RadialItemOffset[] = [];
  const invSpan = 1 / (count - 1);
  for (let i = 0; i < count; i++) {
    const t = i * invSpan;
    const deg = startDeg + (endDeg - startDeg) * t;
    const rad = deg * DEG_TO_RAD;
    out.push({
      dx: Math.round(Math.cos(rad) * radiusPx),
      dy: Math.round(Math.sin(rad) * radiusPx),
    });
  }
  return out;
}

export interface StickClampResult {
  normX: number;
  normY: number;
  knobX: number;
  knobY: number;
}

/**
 * Clamps virtual joystick pointer delta to a circular deadzone-free thumb area
 * and outputs normalized [-1..1] pan axes plus pixel offset for the thumb knob.
 */
export function clampStickDelta(dx: number, dy: number, maxRadius: number): StickClampResult {
  const safeR = Math.max(1, maxRadius);
  const distSq = dx * dx + dy * dy;
  if (distSq <= 1e-8) {
    return { normX: 0, normY: 0, knobX: 0, knobY: 0 };
  }
  const dist = Math.sqrt(distSq);
  const clamped = Math.min(dist, safeR);
  const ux = dx / dist;
  const uy = dy / dist;
  const knobX = ux * clamped;
  const knobY = uy * clamped;
  return {
    normX: Number((knobX / safeR).toFixed(4)),
    normY: Number((knobY / safeR).toFixed(4)),
    knobX,
    knobY,
  };
}

/**
 * Clamps HUD UI scale factor strictly to [0.8, 1.5].
 */
export function clampUiScale(scale: number): number {
  if (!Number.isFinite(scale)) return 1;
  return Math.min(1.5, Math.max(0.8, Number(scale.toFixed(2))));
}

/**
 * Builds an SVG donut-sector path for the 4-sector PC Radial Pattern Wheel.
 */
export function computeSvgSectorPath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number,
): string {
  const a0 = startDeg * DEG_TO_RAD;
  const a1 = endDeg * DEG_TO_RAD;
  const cos0 = Math.cos(a0);
  const sin0 = Math.sin(a0);
  const cos1 = Math.cos(a1);
  const sin1 = Math.sin(a1);
  const x0Outer = (cx + cos0 * outerR).toFixed(2);
  const y0Outer = (cy + sin0 * outerR).toFixed(2);
  const x1Outer = (cx + cos1 * outerR).toFixed(2);
  const y1Outer = (cy + sin1 * outerR).toFixed(2);
  const x1Inner = (cx + cos1 * innerR).toFixed(2);
  const y1Inner = (cy + sin1 * innerR).toFixed(2);
  const x0Inner = (cx + cos0 * innerR).toFixed(2);
  const y0Inner = (cy + sin0 * innerR).toFixed(2);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${x0Outer} ${y0Outer} A ${outerR} ${outerR} 0 ${largeArc} 1 ${x1Outer} ${y1Outer} L ${x1Inner} ${y1Inner} A ${innerR} ${innerR} 0 ${largeArc} 0 ${x0Inner} ${y0Inner} Z`;
}

/**
 * Determines which of 4 radial wheel sectors (-135..-45, -45..45, 45..135, 135..225)
 * the pointer offset (dx, dy) selects, returning null inside the deadzone.
 */
export function pickRadialSectorIndex(dx: number, dy: number, deadzonePx = 18): number | null {
  if (dx * dx + dy * dy < deadzonePx * deadzonePx) return null;
  let deg = Math.atan2(dy, dx) * RAD_TO_DEG;
  if (deg < -135) deg += 360;
  if (deg >= -135 && deg < -45) return 0; // Top
  if (deg >= -45 && deg < 45) return 1;   // Right
  if (deg >= 45 && deg < 135) return 2;   // Bottom
  return 3;                                // Left
}

