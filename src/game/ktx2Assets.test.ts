import assert from 'node:assert/strict';
import test from 'node:test';
import { Ktx2TexturePipeline, resolveKtx2Config } from './ktx2Assets';

test('resolveKtx2Config disables external requests by default when env vars are unset', () => {
  const cfg = resolveKtx2Config({});
  assert.equal(cfg.enabled, false);
  assert.deepEqual(cfg.textureUrls, {});
});

test('resolveKtx2Config parses explicit manifest when VITE_KTX2_TRANSCODER_PATH is configured', () => {
  const cfg = resolveKtx2Config({
    VITE_KTX2_TRANSCODER_PATH: '/assets/basis',
    VITE_KTX2_MANIFEST: JSON.stringify({
      earthMap: '/assets/ktx2/earth.ktx2',
      stoneMap: '/assets/ktx2/stone.ktx2',
    }),
  });
  assert.equal(cfg.enabled, true);
  assert.equal(cfg.transcoderPath, '/assets/basis/');
  assert.equal(cfg.textureUrls.earthMap, '/assets/ktx2/earth.ktx2');
  assert.equal(cfg.textureUrls.stoneMap, '/assets/ktx2/stone.ktx2');
});

test('Ktx2TexturePipeline resolves null cleanly without network calls when unconfigured', async () => {
  const pipeline = new Ktx2TexturePipeline(undefined, resolveKtx2Config({}));
  assert.equal(pipeline.isEnabled(), false);
  const res = await pipeline.loadOptionalTexture('earthMap');
  assert.equal(res, null);

  const mockMat = { map: null, needsUpdate: false };
  pipeline.bindMaterialSlot('earthMap', mockMat, { srgb: true });
  assert.equal(mockMat.map, null);
  assert.equal(mockMat.needsUpdate, false);

  pipeline.dispose();
  assert.equal(pipeline.isEnabled(), false);
});

test('resolveKtx2Config filters javascript: URLs and Ktx2TexturePipeline reports initial stats', () => {
  const cfg = resolveKtx2Config({
    VITE_KTX2_TRANSCODER_PATH: '/assets/basis',
    VITE_KTX2_MANIFEST: JSON.stringify({
      earthMap: '  /assets/ktx2/earth.ktx2  ',
      badSlot: 'javascript:alert(1)',
      emptySlot: '   ',
    }),
  });
  assert.equal(cfg.enabled, true);
  assert.equal(cfg.textureUrls.earthMap, '/assets/ktx2/earth.ktx2');
  assert.equal(cfg.textureUrls.badSlot, undefined);
  assert.equal(cfg.textureUrls.emptySlot, undefined);

  const pipeline = new Ktx2TexturePipeline(undefined, cfg);
  const stats = pipeline.getLoadStats();
  assert.equal(stats.configured, 1);
  assert.equal(stats.loaded, 0);
  assert.equal(stats.failed, 0);
  assert.equal(stats.progress, 0);
});

