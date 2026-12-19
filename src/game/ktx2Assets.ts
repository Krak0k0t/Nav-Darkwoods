import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

export interface Ktx2AssetConfig {
  enabled: boolean;
  transcoderPath: string;
  textureUrls: Partial<Record<string, string>>;
}

const DEFAULT_TRANSCODER_PATH = '/basis/';

export function resolveKtx2Config(
  env?: Record<string, string | undefined>,
): Ktx2AssetConfig {
  const source =
    env ??
    (typeof import.meta !== 'undefined' && (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ? (import.meta as unknown as { env: Record<string, string | undefined> }).env
      : {});

  const transcoderPath = (source.VITE_KTX2_TRANSCODER_PATH ?? '').trim();
  const manifestRaw = (source.VITE_KTX2_MANIFEST ?? '').trim();

  if (!transcoderPath) {
    return {
      enabled: false,
      transcoderPath: DEFAULT_TRANSCODER_PATH,
      textureUrls: {},
    };
  }

  let textureUrls: Partial<Record<string, string>> = {};
  if (manifestRaw) {
    try {
      const parsed = JSON.parse(manifestRaw) as Record<string, unknown>;
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string') {
          const clean = v.trim();
          const lower = clean.toLowerCase();
          if (
            clean.length > 0 &&
            !lower.startsWith('javascript:') &&
            !lower.startsWith('vbscript:') &&
            !lower.startsWith('data:text/html')
          ) {
            textureUrls[k] = clean;
          }
        }
      }
    } catch {
      textureUrls = {};
    }
  }

  return {
    enabled: Object.keys(textureUrls).length > 0,
    transcoderPath: transcoderPath.endsWith('/') ? transcoderPath : `${transcoderPath}/`,
    textureUrls,
  };
}

export interface Ktx2LoadStats {
  configured: number;
  loaded: number;
  failed: number;
  progress: number;
}

export class Ktx2TexturePipeline {
  private loader: KTX2Loader | null = null;
  private cache = new Map<string, Promise<THREE.CompressedTexture | null>>();
  private boundMaterialSlots = new WeakMap<object, string>();
  private ownedTextures: THREE.CompressedTexture[] = [];
  private disposed = false;
  private loadedCount = 0;
  private failedCount = 0;
  private readonly maxDeviceAniso: number;
  private readonly config: Ktx2AssetConfig;
  private readonly configuredCount: number;

  constructor(renderer?: THREE.WebGLRenderer, config?: Ktx2AssetConfig) {
    this.config = config ?? resolveKtx2Config();
    this.configuredCount = Object.keys(this.config.textureUrls).length;
    this.maxDeviceAniso = renderer ? Math.max(1, renderer.capabilities.getMaxAnisotropy()) : 4;
    if (this.config.enabled && renderer) {
      this.loader = new KTX2Loader();
      this.loader.setTranscoderPath(this.config.transcoderPath);
      this.loader.detectSupport(renderer);
    }
  }

  public isEnabled(): boolean {
    return !this.disposed && this.config.enabled && this.loader !== null;
  }

  public getConfiguredUrl(slotKey: string): string | null {
    return this.config.textureUrls[slotKey] ?? null;
  }

  public getLoadStats(): Ktx2LoadStats {
    const settled = this.loadedCount + this.failedCount;
    return {
      configured: this.configuredCount,
      loaded: this.loadedCount,
      failed: this.failedCount,
      progress: this.configuredCount > 0 ? Math.min(1, settled / this.configuredCount) : 1,
    };
  }

  public loadOptionalTexture(
    slotKey: string,
    opts?: { srgb?: boolean; repeatX?: number; repeatY?: number; maxAniso?: number },
  ): Promise<THREE.CompressedTexture | null> {
    const url = this.getConfiguredUrl(slotKey);
    if (!this.isEnabled() || !url || !this.loader) {
      return Promise.resolve(null);
    }

    const cacheKey = `${url}|${opts?.srgb ? 1 : 0}|${opts?.repeatX ?? ''}|${opts?.repeatY ?? ''}`;
    const existing = this.cache.get(cacheKey);
    if (existing) return existing;

    const loader = this.loader;
    const promise = new Promise<THREE.CompressedTexture | null>((resolve) => {
      loader.load(
        url,
        (tex) => {
          if (this.disposed) {
            tex.dispose();
            resolve(null);
            return;
          }
          tex.colorSpace = opts?.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          if (opts?.repeatX !== undefined && opts?.repeatY !== undefined) {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(opts.repeatX, opts.repeatY);
          }
          if (opts?.maxAniso) {
            tex.anisotropy = Math.max(1, Math.min(this.maxDeviceAniso, opts.maxAniso));
          }
          tex.needsUpdate = true;
          this.ownedTextures.push(tex);
          this.loadedCount += 1;
          resolve(tex);
        },
        undefined,
        () => {
          this.failedCount += 1;
          resolve(null);
        },
      );
    });

    this.cache.set(cacheKey, promise);
    return promise;
  }

  /**
   * Асинхронно заменяет .map на живом PBR-материале сжатой KTX2-текстурой, если слот сконфигурирован.
   */
  public bindMaterialSlot(
    slotKey: string,
    material: { map: THREE.Texture | null; needsUpdate: boolean; userData?: { disposed?: boolean } },
    opts?: { srgb?: boolean; repeatX?: number; repeatY?: number; maxAniso?: number },
  ): void {
    if (!this.isEnabled() || !this.getConfiguredUrl(slotKey)) return;
    if (material.userData?.disposed || this.boundMaterialSlots.get(material) === slotKey) return;
    this.boundMaterialSlots.set(material, slotKey);
    void this.loadOptionalTexture(slotKey, opts).then((compressed) => {
      if (
        !compressed ||
        this.disposed ||
        material.userData?.disposed ||
        this.boundMaterialSlots.get(material) !== slotKey ||
        material.map === compressed
      ) {
        return;
      }
      material.map = compressed;
      material.needsUpdate = true;
    });
  }

  public dispose(): void {
    this.disposed = true;
    for (let i = 0; i < this.ownedTextures.length; i++) {
      this.ownedTextures[i].dispose();
    }
    this.ownedTextures = [];
    this.cache.clear();
    this.loader?.dispose();
    this.loader = null;
  }
}
