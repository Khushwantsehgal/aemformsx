import {
  copyFile, mkdir, readFile, readdir, writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

export default async function prepareDA(projectRoot, output) {
  const content = path.join(projectRoot, 'content');
  const { org, site } = JSON.parse(await readFile(path.join(content, '.aem-studio-da.json'), 'utf8'));
  if (![org, site].every((value) => typeof value === 'string' && /^[a-z0-9-]+$/.test(value))) {
    throw new Error('DA export requires a valid org and site in the Studio DA configuration.');
  }
  const contentOrigin = `https://content.da.live/${org}/${site}`;
  const media = [];
  const pages = [];
  async function collect(directory, relative = '') {
    const entries = await readdir(directory, { withFileTypes: true });
    await Promise.all(entries.map(async (entry) => {
      if (!entry.name.startsWith('.')) {
        const file = path.posix.join(relative, entry.name);
        if (entry.isDirectory()) {
          await collect(path.join(directory, entry.name), file);
        } else if (entry.isFile()) {
          if (file.endsWith('.html')) pages.push(file);
          else if (file.startsWith('images/')) media.push(file);
          else throw new Error(`Unclassified content file: ${file}`);
        }
      }
    }));
  }
  await collect(content);
  media.sort();
  pages.sort();
  const assets = new Set(media.map((file) => `/content/${file}`));
  const documents = await Promise.all(pages.map(async (file) => {
    const html = await readFile(path.join(content, file), 'utf8');
    const exported = html.replace(/(\bsrc\s*=\s*["'])(\/content\/images\/[^"']+)(["'])/g, (match, prefix, src, suffix) => {
      if (!assets.has(src)) throw new Error(`${file}: missing image ${src}`);
      return `${prefix}${contentOrigin}${src}${suffix}`;
    });
    if (/\bsrc\s*=\s*["']about:error["']/.test(exported)) {
      throw new Error(`${file}: invalid about:error image source`);
    }
    return { file, html: exported };
  }));
  const manifest = {
    org,
    site,
    instructions: 'Upload assets before pages. This export does not upload, preview or publish.',
    assets: media.map((file) => `content/${file}`),
    pages,
  };
  await Promise.all(media.map(async (file) => {
    const destination = path.join(output, 'source', 'content', file);
    await mkdir(path.dirname(destination), { recursive: true });
    await copyFile(path.join(content, file), destination);
  }));
  await Promise.all(documents.map(async ({ file, html }) => {
    const destination = path.join(output, 'source', file);
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, html);
  }));
  await writeFile(path.join(output, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const manifest = await prepareDA(root, path.join(root, '.da-export'));
  // eslint-disable-next-line no-console
  console.log(`Prepared ${manifest.assets.length} assets and ${manifest.pages.length} pages in .da-export/. No remote changes made.`);
}
