import * as THREE from 'three';

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  gravity: number;
}

const MAX_PARTICLES = 320;
const TWO_PI = Math.PI * 2;
const _mat4 = new THREE.Matrix4();
const _DEAD_PARTICLE_MATRIX = new THREE.Matrix4().compose(
  new THREE.Vector3(0, -50, 0),
  new THREE.Quaternion(),
  new THREE.Vector3(0.001, 0.001, 0.001),
);
const _color = new THREE.Color();

export class PooledParticleSystem {
  public readonly mesh: THREE.InstancedMesh;
  private readonly slots: ParticleSlot[] = [];
  private readonly activeIndices = new Int16Array(MAX_PARTICLES);
  private cursor = 0;
  private activeCount = 0;
  private colorDirty = false;

  constructor() {
    const geom = new THREE.OctahedronGeometry(0.14, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(geom, mat, MAX_PARTICLES);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.slots.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0,
        gravity: 0,
      });
      this.mesh.setMatrixAt(i, _DEAD_PARTICLE_MATRIX);
      this.mesh.setColorAt(i, _color.setRGB(1, 1, 1));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  private allocSlot(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    scale: number,
    gravity: number,
  ): void {
    const idx = this.cursor;
    const slot = this.slots[idx];
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;
    if (!slot.active) {
      slot.active = true;
      this.activeIndices[this.activeCount++] = idx;
      this.mesh.visible = true;
    }
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.life = life;
    slot.maxLife = life;
    slot.scale = scale;
    slot.gravity = gravity;
    this.mesh.setColorAt(idx, _color);
    this.colorDirty = true;
  }

  public spawnBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    hexColor: number,
    speed = 4.2,
    scale = 1.0,
    gravity = 6.5,
    maxLife = 0.65,
  ): void {
    _color.setHex(hexColor);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * TWO_PI;
      const horiz = (0.3 + Math.random() * 0.7) * speed;
      this.allocSlot(
        x + (Math.random() - 0.5) * 0.35,
        y + Math.random() * 0.3,
        z + (Math.random() - 0.5) * 0.35,
        Math.cos(angle) * horiz,
        (0.4 + Math.random() * 0.85) * speed,
        Math.sin(angle) * horiz,
        maxLife * (0.65 + Math.random() * 0.5),
        scale * (0.7 + Math.random() * 0.6),
        gravity,
      );
    }
  }

  public spawnDirectionalSparks(
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirZ: number,
    hexColor: number,
    count = 8,
    speed = 5.4,
    scale = 0.72,
  ): void {
    _color.setHex(hexColor);
    const len = Math.sqrt(dirX * dirX + dirZ * dirZ) || 1;
    const invLen = 1 / len;
    const nx = dirX * invLen;
    const nz = dirZ * invLen;
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 1.1;
      const cos = Math.cos(spread);
      const sin = Math.sin(spread);
      const spd = speed * (0.55 + Math.random() * 0.65);
      this.allocSlot(
        x,
        y,
        z,
        (nx * cos - nz * sin) * spd,
        (0.28 + Math.random() * 0.65) * spd,
        (nx * sin + nz * cos) * spd,
        0.28 + Math.random() * 0.24,
        scale * (0.65 + Math.random() * 0.5),
        8.5,
      );
    }
  }

  public spawnMote(x: number, y: number, z: number, hexColor: number, scale = 0.75): void {
    _color.setHex(hexColor);
    this.allocSlot(
      x,
      y,
      z,
      (Math.random() - 0.5) * 0.55,
      0.9 + Math.random() * 1.1,
      (Math.random() - 0.5) * 0.55,
      1.1 + Math.random() * 0.6,
      scale,
      -0.35,
    );
  }

  public spawnWeatherMote(
    x: number,
    y: number,
    z: number,
    hexColor: number,
    vx: number,
    vy: number,
    vz: number,
    gravity = 0,
    scale = 0.7,
    life = 2.4,
  ): void {
    _color.setHex(hexColor);
    this.allocSlot(x, y, z, vx, vy, vz, life, scale, gravity);
  }

  public update(dt: number): void {
    if (this.colorDirty && this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
      this.colorDirty = false;
    }
    if (this.activeCount === 0) return;

    const airDrag = 1 - Math.min(0.4, dt * 1.35);
    const te = _mat4.elements;
    for (let i = this.activeCount - 1; i >= 0; i--) {
      const slotIdx = this.activeIndices[i];
      const s = this.slots[slotIdx];
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        const lastPos = --this.activeCount;
        if (i !== lastPos) {
          this.activeIndices[i] = this.activeIndices[lastPos];
        }
        this.mesh.setMatrixAt(slotIdx, _DEAD_PARTICLE_MATRIX);
        continue;
      }

      s.vx *= airDrag;
      s.vz *= airDrag;
      s.vy -= s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      const t = s.life / s.maxLife;
      const curScale = Math.max(0.01, s.scale * t);

      const speedStretch = 1 + Math.min(1.15, (Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.vz)) * 0.1);
      const sxScale = curScale * 0.88;
      const syScale = curScale * speedStretch;
      // Direct Euler XYZ (rz = 0) * Scale matrix build without Quaternion/Euler callbacks
      const rx = s.life * 4;
      const ry = s.life * 3;
      const sx = Math.sin(rx);
      const cx = Math.cos(rx);
      const sy = Math.sin(ry);
      const cy = Math.cos(ry);

      te[0] = cy * sxScale;
      te[1] = sx * sy * sxScale;
      te[2] = -cx * sy * sxScale;
      te[3] = 0;
      te[4] = 0;
      te[5] = cx * syScale;
      te[6] = sx * syScale;
      te[7] = 0;
      te[8] = sy * sxScale;
      te[9] = -sx * cy * sxScale;
      te[10] = cx * cy * sxScale;
      te[11] = 0;
      te[12] = s.x;
      te[13] = s.y;
      te[14] = s.z;
      te[15] = 1;
      this.mesh.setMatrixAt(slotIdx, _mat4);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.activeCount === 0) {
      this.mesh.visible = false;
    }
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
