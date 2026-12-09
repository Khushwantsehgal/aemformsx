import assert from 'node:assert/strict';
import {
  mkdir, mkdtemp, readFile, rm, writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
// eslint-disable-next-line import/extensions
import prepareDA from '../tools/prepare-da.mjs';

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'forms-da-export-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'content', 'images'), { recursive: true });
  await writeFile(path.join(root, 'content', '.aem-studio-da.json'), JSON.stringify({
    org: 'test-org', site: 'test-site',
  }));
  return root;
}

test('DA export includes media at authored paths and preserves local EDS markup', async (t) => {
  const root = await fixture(t);
  const html = '<head><title>Test</title></head><body><main><div><div class="columns featured"><div><div><picture><img src="/content/images/cover.svg" alt="Cover"></picture></div><div>Brief</div></div></div></div></main></body>';
  await writeFile(path.join(root, 'content', 'index.html'), html);
  await writeFile(path.join(root, 'content', 'images', 'cover.svg'), '<svg/>');
  await writeFile(path.join(root, 'content', '.private-token'), 'not exported');
  const output = path.join(root, 'export');
  const manifest = await prepareDA(root, output);
  assert.deepEqual(manifest.assets, ['content/images/cover.svg']);
  assert.deepEqual(manifest.pages, ['index.html']);
  assert.equal(await readFile(path.join(root, 'content', 'index.html'), 'utf8'), html);
  assert.equal(
    await readFile(path.join(output, 'source', 'index.html'), 'utf8'),
    html.replace('src="/content/', 'src="https://content.da.live/test-org/test-site/content/'),
  );
  assert.equal(await readFile(path.join(output, 'source', 'content', 'images', 'cover.svg'), 'utf8'), '<svg/>');
  await assert.rejects(readFile(path.join(output, 'source', '.private-token')), { code: 'ENOENT' });
});

test('DA export rejects missing images before writing an incomplete bundle', async (t) => {
  const root = await fixture(t);
  await writeFile(path.join(root, 'content', 'index.html'), '<img src="/content/images/missing.webp">');
  const output = path.join(root, 'export');
  await assert.rejects(prepareDA(root, output), /missing image/);
  await assert.rejects(readFile(path.join(output, 'manifest.json')), { code: 'ENOENT' });
});
