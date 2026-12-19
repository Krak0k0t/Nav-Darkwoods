export interface AnklePitchInput {
  stridePhase: number;
  speedNorm: number;
  isSwimming: boolean;
  isFlying: boolean;
  jumpProgress: number;
  landSquash: number;
  moving: boolean;
  swimCycle: number;
}

export interface AnklePitchOutput {
  leftFootPitch: number;
  rightFootPitch: number;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function computeBipedAnklePitch(
  input: AnklePitchInput,
  out: AnklePitchOutput = { leftFootPitch: 0, rightFootPitch: 0 },
): AnklePitchOutput {
  if (input.isFlying) {
    // Relaxed plantarflexed feet tucked under wings during flight
    out.leftFootPitch = 0.48;
    out.rightFootPitch = 0.42;
    return out;
  }

  if (input.isSwimming) {
    // Plantarflexed flutter-kick ankles aligned with water resistance
    const kick = Math.sin(input.swimCycle);
    out.leftFootPitch = 0.56 + kick * 0.22;
    out.rightFootPitch = 0.56 - kick * 0.22;
    return out;
  }

  if (input.jumpProgress > 0) {
    // Phase 1: toe push-off (plantarflex); Phase 2: midair tuck; Phase 3: dorsiflexion to meet ground
    const jp = clamp(input.jumpProgress, 0, 1);
    if (jp < 0.25) {
      const t = jp / 0.25;
      out.leftFootPitch = lerp(0.38, 0.16, t);
      out.rightFootPitch = lerp(0.42, 0.18, t);
      return out;
    }
    if (jp < 0.7) {
      out.leftFootPitch = 0.22;
      out.rightFootPitch = 0.12;
      return out;
    }
    const prep = (jp - 0.7) / 0.3;
    out.leftFootPitch = lerp(0.22, -0.26, prep);
    out.rightFootPitch = lerp(0.12, -0.22, prep);
    return out;
  }

  if (input.landSquash > 0) {
    // Dorsiflexion absorbing downward kinetic energy
    const sq = clamp(input.landSquash, 0, 1);
    out.leftFootPitch = -0.34 * sq;
    out.rightFootPitch = -0.3 * sq;
    return out;
  }

  if (!input.moving) {
    out.leftFootPitch = 0.02;
    out.rightFootPitch = -0.02;
    return out;
  }

  // Natural heel-strike -> flat stance -> toe push-off across stride cycle
  const sn = clamp(input.speedNorm, 0, 1.35);
  const sL = Math.sin(input.stridePhase);
  const cL = Math.cos(input.stridePhase);
  out.leftFootPitch = clamp((-sL * 0.28 + cL * 0.18) * sn, -0.45, 0.48);
  out.rightFootPitch = clamp((sL * 0.28 - cL * 0.18) * sn, -0.45, 0.48);
  return out;
}

export interface BreathingOffset {
  chestScaleXZ: number;
  chestScaleY: number;
  shoulderLiftY: number;
}

export function computeBreathingOffset(
  elapsed: number,
  stridePhase: number,
  exertion: number,
  out: BreathingOffset = { chestScaleXZ: 1, chestScaleY: 1, shoulderLiftY: 0 },
): BreathingOffset {
  const clampedEx = clamp(exertion, 0, 1.5);
  const rate = 2.1 + clampedEx * 1.8;
  const amp = 0.014 + clampedEx * 0.014;
  const wave = Math.sin(elapsed * rate + stridePhase * 0.5);
  out.chestScaleXZ = 1 + wave * amp;
  out.chestScaleY = 1 + wave * (amp * 0.55);
  out.shoulderLiftY = wave * (amp * 0.65);
  return out;
}

export interface WingFlapPose {
  leftZ: number;
  rightZ: number;
  leftSweepY: number;
  rightSweepY: number;
}

export function computeBiomeWingFlap(
  elapsed: number,
  stridePhase: number,
  moving: boolean,
  windup: boolean,
  isHeavy: boolean,
  out: WingFlapPose = { leftZ: 0, rightZ: 0, leftSweepY: 0, rightSweepY: 0 },
): WingFlapPose {
  const freq = moving || windup ? (isHeavy ? 9.8 : 11.8) : 4.2;
  const phase = elapsed * freq + stridePhase;
  const amp = isHeavy ? (moving ? 0.72 : 0.38) : moving ? 0.42 : 0.22;
  // Asymmetric downstroke (snappy harmonic) vs softer upstroke recovery
  const power = (Math.sin(phase) + 0.28 * Math.sin(phase * 2 - 0.35)) * amp;
  const sweep = Math.cos(phase) * (moving ? 0.28 : 0.1);
  out.leftZ = -power;
  out.rightZ = power;
  out.leftSweepY = sweep;
  out.rightSweepY = -sweep;
  return out;
}

export interface CameraRecoilImpulse {
  vx: number;
  vz: number;
}

export function computeCameraRecoilImpulse(
  dxFromCam: number,
  dzFromCam: number,
  strength: number,
): CameraRecoilImpulse {
  const lenSq = dxFromCam * dxFromCam + dzFromCam * dzFromCam;
  const safeStrength = clamp(strength, 0, 2.5);
  if (lenSq < 0.0025) {
    return { vx: 0, vz: safeStrength * 0.75 };
  }
  const invLen = 1 / Math.sqrt(lenSq);
  // Nudge camera away from impact vector for crisp directional weight
  return {
    vx: -dxFromCam * invLen * safeStrength,
    vz: -dzFromCam * invLen * safeStrength,
  };
}

export interface RecoilDampingState {
  x: number;
  z: number;
  vx: number;
  vz: number;
}

export function stepRecoilDamping(
  x: number,
  z: number,
  vx: number,
  vz: number,
  dt: number,
  out: RecoilDampingState = { x: 0, z: 0, vx: 0, vz: 0 },
): RecoilDampingState {
  const safeDt = clamp(dt, 0, 0.05);
  const springK = 88;
  const damping = 13.5;
  const ax = -springK * x - damping * vx;
  const az = -springK * z - damping * vz;
  const nextVx = vx + ax * safeDt;
  const nextVz = vz + az * safeDt;
  out.x = clamp(x + nextVx * safeDt, -1.6, 1.6);
  out.z = clamp(z + nextVz * safeDt, -1.6, 1.6);
  out.vx = nextVx;
  out.vz = nextVz;
  return out;
}

export interface FencingKinematics {
  rShoulderX: number;
  rShoulderZ: number;
  lShoulderX: number;
  lShoulderZ: number;
  rElbowX: number;
  lElbowX: number;
  weaponRotX: number;
  weaponRotY: number;
  weaponRotZ: number;
  shieldRotX: number;
  shieldRotY: number;
  torsoPitch: number;
  torsoYaw: number;
  torsoRoll: number;
  lungeHipX: number;
  lungeAnkleX: number;
}

/**
 * Рассчитывает биомеханику 3-ударного фехтовального комбо (замах, выпад/удар, закрытие щитом).
 */
export function computeFencingKinematics(
  comboBeat: number,
  isWindup: boolean,
  isFollowThrough: boolean,
  baseShieldYaw: number,
  out: FencingKinematics = {
    rShoulderX: 0,
    rShoulderZ: 0,
    lShoulderX: 0,
    lShoulderZ: 0,
    rElbowX: -0.2,
    lElbowX: -0.2,
    weaponRotX: 0,
    weaponRotY: 0,
    weaponRotZ: 0,
    shieldRotX: 0,
    shieldRotY: 0,
    torsoPitch: 0,
    torsoYaw: 0,
    torsoRoll: 0,
    lungeHipX: 0,
    lungeAnkleX: 0,
  },
): FencingKinematics {
  const comboSign = comboBeat === 1 ? -1 : 1;
  if (isWindup) {
    if (comboBeat === 2) {
      out.rShoulderX = -1.88;
      out.rShoulderZ = -0.14;
      out.lShoulderX = -0.96;
      out.lShoulderZ = 0.24;
      out.rElbowX = -0.54;
      out.lElbowX = -0.68;
      out.weaponRotX = -0.48;
      out.weaponRotY = 0.12;
      out.weaponRotZ = 0.08;
      out.shieldRotX = 0.26;
      out.shieldRotY = -0.36;
      out.torsoPitch = -0.15;
      out.torsoYaw = -0.2;
      out.torsoRoll = -0.06;
      out.lungeHipX = -0.22;
      out.lungeAnkleX = 0.16;
      return out;
    }
    out.rShoulderX = -1.28;
    out.rShoulderZ = comboSign * -0.34;
    out.lShoulderX = -0.76;
    out.lShoulderZ = 0.18;
    out.rElbowX = -0.74;
    out.lElbowX = -0.64;
    out.weaponRotX = -0.36;
    out.weaponRotY = comboSign * 0.28;
    out.weaponRotZ = comboSign * -0.28;
    out.shieldRotX = 0.22;
    out.shieldRotY = -0.28;
    out.torsoPitch = 0.08;
    out.torsoYaw = -0.44 * comboSign;
    out.torsoRoll = comboSign * -0.06;
    out.lungeHipX = -0.16;
    out.lungeAnkleX = 0.12;
    return out;
  }

  if (isFollowThrough) {
    if (comboBeat === 2) {
      out.rShoulderX = 1.12;
      out.rShoulderZ = 0.08;
      out.lShoulderX = -0.44;
      out.lShoulderZ = 0.14;
      out.rElbowX = -0.06;
      out.lElbowX = -0.56;
      out.weaponRotX = 0.64;
      out.weaponRotY = 0;
      out.weaponRotZ = 0;
      out.shieldRotX = -0.12;
      out.shieldRotY = -0.26;
      out.torsoPitch = 0.28;
      out.torsoYaw = 0.26;
      out.torsoRoll = 0.08;
      out.lungeHipX = 0.34;
      out.lungeAnkleX = -0.22;
      return out;
    }
    out.rShoulderX = 1.0;
    out.rShoulderZ = comboSign * 0.42;
    out.lShoulderX = -0.4;
    out.lShoulderZ = 0.12;
    out.rElbowX = -0.1;
    out.lElbowX = -0.54;
    out.weaponRotX = 0.5;
    out.weaponRotY = comboSign * -0.5;
    out.weaponRotZ = comboSign * 0.4;
    out.shieldRotX = -0.08;
    out.shieldRotY = -0.34;
    out.torsoPitch = 0.17;
    out.torsoYaw = 0.44 * comboSign;
    out.torsoRoll = comboSign * 0.08;
    out.lungeHipX = 0.28;
    out.lungeAnkleX = -0.18;
    return out;
  }

  out.rShoulderX = 0;
  out.rShoulderZ = 0;
  out.lShoulderX = 0;
  out.lShoulderZ = 0;
  out.rElbowX = -0.2;
  out.lElbowX = -0.2;
  out.weaponRotX = 0;
  out.weaponRotY = 0;
  out.weaponRotZ = 0;
  out.shieldRotX = 0;
  out.shieldRotY = baseShieldYaw;
  out.torsoPitch = 0;
  out.torsoYaw = 0;
  out.torsoRoll = 0;
  out.lungeHipX = 0;
  out.lungeAnkleX = 0;
  return out;
}

export interface ArcheryKinematics {
  torsoYaw: number;
  headYaw: number;
  lShoulderX: number;
  lShoulderZ: number;
  lElbowX: number;
  rShoulderX: number;
  rElbowX: number;
  stringZ: number;
  arrowZ: number;
  arrowVisible: boolean;
}

/**
 * Рассчитывает биомеханику натяжения лука, прицеливания и спуска тетивы.
 */
export function computeArcheryKinematics(
  isWindup: boolean,
  isFollowThrough: boolean,
  drawAlpha: number,
  out: ArcheryKinematics = {
    torsoYaw: 0,
    headYaw: 0,
    lShoulderX: 0,
    lShoulderZ: 0,
    lElbowX: 0,
    rShoulderX: 0,
    rElbowX: 0,
    stringZ: 0.16,
    arrowZ: 0.26,
    arrowVisible: false,
  },
): ArcheryKinematics {
  const d = clamp(drawAlpha, 0, 1);
  if (isWindup) {
    out.torsoYaw = 0.58;
    out.headYaw = -0.5;
    out.lShoulderX = -1.3;
    out.lShoulderZ = 0.24;
    out.lElbowX = -0.14;
    out.rShoulderX = lerp(-1.12, -1.44, d);
    out.rElbowX = lerp(-0.62, -1.28, d);
    out.stringZ = lerp(0.14, -0.02, d);
    out.arrowZ = lerp(0.26, 0.1, d);
    out.arrowVisible = true;
    return out;
  }
  out.torsoYaw = isFollowThrough ? 0.46 : 0;
  out.headYaw = isFollowThrough ? -0.4 : 0;
  out.lShoulderX = -1.24;
  out.lShoulderZ = 0.22;
  out.lElbowX = -0.16;
  out.rShoulderX = -0.68;
  out.rElbowX = -0.16;
  out.stringZ = 0.16;
  out.arrowZ = 0.26;
  out.arrowVisible = !isFollowThrough;
  return out;
}

export type HandGestureMode = 'idle' | 'move' | 'melee' | 'bow_draw' | 'bow_release' | 'cast' | 'swim' | 'jump';

export interface HandFingerPose {
  rightCurl: number;
  leftCurl: number;
  rightThumbOppose: number;
  leftThumbOppose: number;
}

/**
 * Рассчитывает сжатие пальцев и противопоставление большого пальца для хватов, стрельбы, магии и плавания.
 */
export function computeHandFingerPose(
  mode: HandGestureMode,
  elapsed: number,
  drawAlpha = 0,
  out: HandFingerPose = { rightCurl: 0, leftCurl: 0, rightThumbOppose: 0, leftThumbOppose: 0 },
): HandFingerPose {
  if (mode === 'melee') {
    out.rightCurl = 0.62;
    out.leftCurl = 0.52;
    out.rightThumbOppose = 0.55;
    out.leftThumbOppose = 0.45;
    return out;
  }
  if (mode === 'bow_draw') {
    const d = clamp(drawAlpha, 0, 1);
    out.rightCurl = lerp(0.45, 0.72, d);
    out.leftCurl = 0.54;
    out.rightThumbOppose = lerp(0.32, 0.52, d);
    out.leftThumbOppose = 0.48;
    return out;
  }
  if (mode === 'bow_release') {
    out.rightCurl = 0.05;
    out.leftCurl = 0.5;
    out.rightThumbOppose = -0.08;
    out.leftThumbOppose = 0.46;
    return out;
  }
  if (mode === 'cast') {
    const weave = Math.sin(elapsed * 7.2) * 0.18;
    out.rightCurl = 0.18 + weave;
    out.leftCurl = 0.18 - weave;
    out.rightThumbOppose = 0.12 - weave * 0.5;
    out.leftThumbOppose = 0.12 + weave * 0.5;
    return out;
  }
  if (mode === 'swim') {
    const strokeCup = Math.sin(elapsed * 6.4) * 0.08;
    out.rightCurl = 0.14 + strokeCup;
    out.leftCurl = 0.14 - strokeCup;
    out.rightThumbOppose = 0.1 + strokeCup * 0.4;
    out.leftThumbOppose = 0.1 - strokeCup * 0.4;
    return out;
  }
  if (mode === 'jump') {
    out.rightCurl = 0.54;
    out.leftCurl = 0.5;
    out.rightThumbOppose = 0.48;
    out.leftThumbOppose = 0.42;
    return out;
  }
  if (mode === 'move') {
    out.rightCurl = 0.34;
    out.leftCurl = 0.3;
    out.rightThumbOppose = 0.28;
    out.leftThumbOppose = 0.24;
    return out;
  }
  const idleWave = Math.sin(elapsed * 2.2) * 0.06;
  out.rightCurl = 0.26 + idleWave;
  out.leftCurl = 0.24 - idleWave;
  out.rightThumbOppose = 0.22 + idleWave * 0.5;
  out.leftThumbOppose = 0.2 - idleWave * 0.5;
  return out;
}

export interface QuadrupedGaitPose {
  frontRightX: number;
  frontLeftX: number;
  hindLeftX: number;
  hindRightX: number;
  hindLeftKneeX: number;
  hindRightKneeX: number;
  spinePitch: number;
  headPitch: number;
}

/**
 * Рассчитывает четырёхлапую биомеханику галопа, рыси, плавания и укуса.
 */
export function computeQuadrupedGait(
  stridePhase: number,
  speedNorm: number,
  isSwimming: boolean,
  biting: boolean,
  elapsed: number,
  out: QuadrupedGaitPose = {
    frontRightX: 0,
    frontLeftX: 0,
    hindLeftX: 0,
    hindRightX: 0,
    hindLeftKneeX: 0,
    hindRightKneeX: 0,
    spinePitch: 0,
    headPitch: 0,
  },
): QuadrupedGaitPose {
  if (isSwimming) {
    const paddle = elapsed * 8.5 + stridePhase;
    const f = Math.sin(paddle) * 0.58;
    const h = -Math.sin(paddle + 0.6) * 0.58;
    out.frontRightX = f;
    out.frontLeftX = -f;
    out.hindLeftX = h;
    out.hindRightX = -h;
    out.hindLeftKneeX = 0.32 + Math.max(0, -h) * 0.35;
    out.hindRightKneeX = 0.32 + Math.max(0, h) * 0.35;
    out.spinePitch = 0.08 + Math.sin(paddle) * 0.05;
    out.headPitch = -0.2;
    return out;
  }
  if (speedNorm > 0.05) {
    const sn = clamp(speedNorm, 0.35, 1.25);
    const amp = 0.74 * sn;
    const frontR = Math.sin(stridePhase) * amp;
    const frontL = Math.sin(stridePhase + 0.26) * amp;
    const hindL = -Math.sin(stridePhase + 0.48) * amp;
    const hindR = -Math.sin(stridePhase + 0.72) * amp;
    const cStride = Math.cos(stridePhase);
    out.frontRightX = frontR;
    out.frontLeftX = frontL;
    out.hindLeftX = hindL;
    out.hindRightX = hindR;
    out.hindLeftKneeX = Math.max(0.04, -hindL * 0.55);
    out.hindRightKneeX = Math.max(0.04, frontR * 0.48);
    out.spinePitch = biting ? -0.18 : cStride * 0.13 * (sn > 1.2 ? 1.2 : sn);
    out.headPitch = biting ? -0.22 : -cStride * 0.09;
    return out;
  }
  out.frontRightX = biting ? -0.46 : 0;
  out.frontLeftX = biting ? -0.46 : 0;
  out.hindLeftX = biting ? 0.3 : 0;
  out.hindRightX = biting ? 0.3 : 0;
  out.hindLeftKneeX = 0.08;
  out.hindRightKneeX = 0.08;
  out.spinePitch = biting ? -0.18 : Math.sin(elapsed * 2.1 + stridePhase) * 0.02;
  out.headPitch = biting ? -0.22 : Math.sin(elapsed * 1.9 + stridePhase) * 0.03;
  return out;
}

export function dampAlpha(lambda: number, dt: number): number {
  const safeDt = clamp(dt, 0, 0.1);
  return 1 - Math.exp(-lambda * safeDt);
}

export function dampWithAlpha(current: number, target: number, alpha: number): number {
  return current + (target - current) * alpha;
}

export function dampValue(current: number, target: number, lambda: number, dt: number): number {
  const safeDt = clamp(dt, 0, 0.1);
  return lerp(current, target, 1 - Math.exp(-lambda * safeDt));
}

export interface FacialExpressionPose {
  blinkAmount: number;
  browFurrow: number;
  jawOpen: number;
  lipTension: number;
  gazeOffsetX: number;
}

/**
 * Биомеханика мимики лица: моргание, сведение бровей, сжатие/пение челюсти и саккады глаз.
 */
export function computeFacialExpressionPose(
  mode: 'idle' | 'windup' | 'hit_flash' | 'cast' | 'sprint',
  elapsed: number,
  seedPhase = 0,
  out: FacialExpressionPose = {
    blinkAmount: 0,
    browFurrow: 0,
    jawOpen: 0,
    lipTension: 0,
    gazeOffsetX: 0,
  },
): FacialExpressionPose {
  // Натуральный ритм моргания каждые ~3.8с + быстрая прищурка при ударе
  const blinkCycle = ((elapsed + seedPhase * 1.7) % 3.8) / 3.8;
  const naturalBlink = blinkCycle > 0.95 ? Math.sin(((blinkCycle - 0.95) / 0.05) * Math.PI) : 0;
  const squint = mode === 'hit_flash' ? 0.72 : mode === 'windup' ? 0.26 : 0;
  out.blinkAmount = clamp(Math.max(naturalBlink, squint), 0, 1);

  out.browFurrow =
    mode === 'windup' ? 0.32 : mode === 'hit_flash' ? 0.42 : mode === 'cast' ? 0.22 : 0.06;
  out.jawOpen =
    mode === 'cast'
      ? 0.26 + Math.abs(Math.sin(elapsed * 8.4)) * 0.14
      : mode === 'windup'
        ? 0.12
        : mode === 'hit_flash'
          ? 0.18
          : 0.02 + Math.max(0, Math.sin(elapsed * 2.1 + seedPhase)) * 0.02;
  out.lipTension = mode === 'sprint' || mode === 'windup' ? 0.18 : 0.04;
  out.gazeOffsetX = Math.sin(elapsed * 1.45 + seedPhase * 2.3) * 0.08;

  return out;
}

export interface SprintBalancePose {
  forwardPitch: number;
  turnRoll: number;
  pelvisCounterRoll: number;
}

/**
 * Наклон корпуса вперёд при разгоне, крен в повороте и противовращение таза.
 */
export function computeSprintLeanAndCounterRoll(
  speedNorm: number,
  turnVel: number,
  stridePhase: number,
  out: SprintBalancePose = { forwardPitch: 0, turnRoll: 0, pelvisCounterRoll: 0 },
): SprintBalancePose {
  const sn = clamp(speedNorm, 0, 1.4);
  out.forwardPitch = sn * 0.16;
  out.turnRoll = clamp(-turnVel * 0.14, -0.22, 0.22);
  out.pelvisCounterRoll = Math.sin(stridePhase) * 0.055 * Math.min(1, sn);
  return out;
}


