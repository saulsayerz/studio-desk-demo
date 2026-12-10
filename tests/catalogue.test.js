import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

test('every built-in catalogue item has a bundled reference photo, credit and description', async () => {
  const root = new URL('../', import.meta.url);
  const vite = await createServer({
    root: fileURLToPath(root), configFile: false, appType: 'custom',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const { CATALOGUE } = await vite.ssrLoadModule('/src/features/catalogue.js');
    assert.ok(CATALOGUE.length > 0);
    for (const item of CATALOGUE) {
      assert.match(item.image ?? '', /^\/src\/assets\/catalogue\/[^/]+\.webp$/, `${item.code} needs a bundled photo`);
      assert.ok(item.imageCredit?.trim(), `${item.code} needs a photo credit`);
      assert.ok(item.imageAlt?.trim(), `${item.code} needs alt text`);
      const photo = await readFile(new URL(item.image.slice(1), root));
      assert.equal(photo.toString('ascii', 8, 12), 'WEBP', `${item.code} photo is not a WebP file`);
    }
  } finally {
    await vite.close();
  }
});
