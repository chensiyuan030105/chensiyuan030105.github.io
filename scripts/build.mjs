import { readFile, writeFile, mkdir, cp, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { Liquid } from 'liquidjs';
import YAML from 'yaml';
import { parseBibliography } from './bibliography.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.join(root, '_site');
const read = file => readFile(path.join(root, file), 'utf8');
const scripts = ['studio.css', 'site.js', 'home.js', 'demos.js', 'pigment.js'];
const hash = createHash('sha256');
for (const name of scripts) hash.update(await read('assets/studio/' + name));
const assetVersion = hash.digest('hex').slice(0, 12);
const cvVersion = createHash('sha256').update(await readFile(path.join(root, 'assets/pdf/cv.pdf'))).digest('hex').slice(0, 12);
const engine = new Liquid({ root: path.join(root, 'studio'), extname: '.html', strictFilters: true });
engine.registerFilter('escape', value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
engine.registerFilter('month', date => new Date(date).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }));

const selected = parseBibliography(await read('_bibliography/papers.bib'))
  .filter(entry => entry.fields.selected === 'true');
const media = YAML.parse(await read('_data/demos.yml'));
const names = value => value ? value.split(' and ').map(s => s.split(', ').reverse().join(' ')) : [];
const previews = new Map(media.map((item, index) => [item.paper_id, { ...item, index }]));
const papers = selected.map(({ id, fields }) => {
  const preview = previews.get(id);
  if (!preview?.poster || !preview.alt) throw Error('Missing preview for ' + id);
  return {
    ...fields, ...preview, id,
    authors: fields.author.replace(/<sup>.*?<\/sup>/g, '').split(' and '),
    equal: names(fields.equal_contrib),
    corresponding: names(fields.corresponding),
    links: [['Paper', fields.pdf], ['Project', fields.website], ['Code', fields.code], ['Publisher', fields.html]]
      .filter(([, href]) => href).map(([label, href]) => ({ label, href }))
  };
}).sort((a, b) => a.index - b.index);
const news = YAML.parse(await read('_data/news.yml'))
  .filter(item => papers.some(paper => paper.id === item.paper_id)).slice(0, 3);
const websiteId = process.env.UMAMI_WEBSITE_ID?.trim() || '';
if (websiteId && !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(websiteId)) {
  throw Error('Expected a UUID for UMAMI_WEBSITE_ID');
}
const pages = [
  { template: 'home', slug: '', title: 'Siyuan Chen', description: 'Siyuan Chen, a PhD student at UBC. Selected publications on fluid simulation, machine learning and biomolecular modeling.' },
  { template: 'publications', slug: 'publications', title: 'Selected Publications — Siyuan Chen', description: 'Selected work by Siyuan Chen on physical simulation, computer graphics and biomolecular modeling.' },
  { template: 'demos', slug: 'demos', title: 'Pigment Flow — Siyuan Chen', description: 'An interactive fluid simulation. Paint and stir pigments in your browser.' },
  { template: 'about', slug: 'about', title: 'About — Siyuan Chen', description: 'Siyuan Chen, a CS PhD student at UBC working on computer graphics, physical simulation, and machine learning.' }
];
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
// Only ship materials used by the current site. The full library stays in the source tree.
const assets = new Set(['assets/studio/fonts', 'assets/studio/mark.svg', 'assets/studio/world.svg', 'assets/img/prof_pic.jpg', 'assets/pdf/cv.pdf',
  ...scripts.map(file => 'assets/studio/' + file)]);
for (const { poster, video } of papers) {
  for (const file of [poster, video].filter(Boolean)) {
    if (!file.startsWith('/assets/') || file.includes('..')) throw Error('Invalid media path ' + file);
    assets.add(file.slice(1));
  }
}
for (const file of assets) await cp(path.join(root, file), path.join(out, file), { recursive: true });
for (const page of pages) {
  const data = { page, papers, news, websiteId, cvVersion, asset_version: assetVersion };
  const content = await engine.renderFile(page.template, data);
  const html = await engine.renderFile('layout', { ...data, content });
  const target = path.join(out, page.slug);
  await mkdir(target, { recursive: true });
  await writeFile(path.join(target, 'index.html'), html);
}
await writeFile(path.join(out, '.nojekyll'), '');
await writeFile(path.join(out, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: https://chensiyuan030105.github.io/sitemap.xml\n');
await writeFile(path.join(out, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + pages.map(p => `<url><loc>https://chensiyuan030105.github.io/${p.slug ? p.slug + '/' : ''}</loc></url>`).join('') + '</urlset>');
console.log(`Built ${pages.length} pages, ${papers.length} selected publications → _site/`);
