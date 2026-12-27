import assert from 'node:assert/strict';
import { readFile, access, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parseBibliography } from './bibliography.mjs';
import YAML from 'yaml';
const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, '_site');
const routes = ['', 'about', 'publications', 'demos'];
const html = new Map();
for (const route of routes) html.set(route, await readFile(path.join(output, route, 'index.html'), 'utf8'));
const websiteId = process.env.UMAMI_WEBSITE_ID?.trim();
let links = 0;
for (const [route, source] of html) {
  assert.equal((source.match(/<h1\b/g) || []).length, 1, `${route}: one h1`);
  assert(source.includes('<nav'), `${route}: navigation`);
  assert(!/{[{%]/.test(source), `${route}: no unresolved template syntax`);
  const counter = [...source.matchAll(/<template><img src="https:\/\/www\.stats4u\.net\/c\/(\d+)-([^"]+)" alt="Visitor counter"><\/template>/g)];
  assert.equal(counter.length, 1, 'Each page has one inert Stats4U counter');
  assert.equal((source.match(/stats4u\.net\/c\//g) || []).length, 1);
  assert.equal(counter[0][1], '2989780291');
  assert(source.includes('href="https://www.stats4u.net/live/' + counter[0][1] + '"'), 'Public report');
  assert.equal(counter[0][2].startsWith('map_w.png?'), !route);
  if (!route) assert(counter[0][2].includes('orte=1') && source.includes('id="visitors"'));
  assert(source.includes('id="include-visits"') && source.includes('Visitor privacy'));
  assert(!/stats4u\.net[^"]*(?:[?&]t=|\.js)/i.test(source), 'No private link or third-party analytics script');
  const trackers = [...source.matchAll(/<script [^>]*src="https:\/\/cloud\.umami\.is\/script\.js"[^>]*>/g)];
  assert.equal(trackers.length, websiteId ? 1 : 0, 'Only enable analytics for a configured site');
  if (websiteId) {
    for (const attribute of ['data-website-id="' + websiteId + '"', 'data-do-not-track="true"', 'data-exclude-search="true"',
      'data-exclude-hash="true"', 'data-domains="chensiyuan030105.github.io"']) assert(trackers[0][0].includes(attribute));
    assert(source.includes('Site analytics'));
  }
  const ids = [...source.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, `${route}: unique IDs`);
  for (const match of source.matchAll(/(?:href|src|poster)="(\/[^"#?]*)(?:[?#][^"]*)?"/g)) {
    let local = path.join(output, match[1]);
    if (local.endsWith(path.sep)) local = path.join(local, 'index.html');
    await access(local).catch(() => assert.fail(`${route}: broken local URL ${match[1]}`)); links++;
  }
}
const entries = parseBibliography(await readFile(path.join(root, '_bibliography/papers.bib'), 'utf8'));

const media = YAML.parse(await readFile(path.join(root, '_data/demos.yml'), 'utf8'));
const selected = entries.filter(entry => entry.fields.selected === 'true');
const expected = ['chen2025fastsubspace', 'chen2026gsprojection', 'chen2026surfacestovolumes',
  'huang2026closingtrajectories', 'wang2026worldparticle', 'huang2026prio', 'liu2025muonbeamline'];
assert.deepEqual(selected.map(entry => entry.id).sort(), [...expected].sort(), 'Selected bibliography');
// The current PDF export stores link annotations as plain URI strings.
const cv = await readFile(path.join(output, 'assets/pdf/cv.pdf'), 'latin1');
const cvPapers = new Set(cv.match(/https:\/\/arxiv\.org\/abs\/\d{4}\.\d{5}/g) || []);
assert.deepEqual(cvPapers, new Set(selected.map(p => p.fields.pdf)), 'CV must match the selected bibliography');
for (const route of ['', 'about']) assert.match(html.get(route), /href="\/assets\/pdf\/cv\.pdf\?v=[a-f0-9]{12}"/);
for (const route of ['', 'publications']) {
  const page = html.get(route);
  assert(page.includes('id="selected-title">Selected Publications<'));
  assert.deepEqual([...page.matchAll(/<article class="paper" id="([^"]+)"/g)].map(m => m[1]), expected);
  assert.equal((page.match(/<strong>Siyuan Chen<\/strong>/g) || []).length, expected.length);
  assert(page.includes('Yue Chang<sup>†</sup>,</span> <span>Chen Geng<sup>†</sup>'), 'PRIO corresponding authors');
  for (const { id, fields } of selected) {
    const article = page.split('id="' + id + '"')[1].split('</article>')[0];
    const preview = media.find(item => item.paper_id === id);
    assert(article.includes('src="' + preview.poster + '"'), 'Missing figure ' + id);
    assert(article.includes('href="' + (preview.video || preview.poster) + '"'), 'Missing media ' + id);
    for (const key of ['pdf', 'website', 'html', 'code']) {
      if (fields[key]) assert(article.includes('href="' + fields[key] + '"'), 'Missing ' + key + ' for ' + id);
    }
  }
}
for (const [route, source] of html) {
  assert(!/All Publications|data-filter=|paper-search|WorldAgent|WorldContact|Factorized Neural|Plasticine3D|SG-Splatting|Open-Boundary Poisson/i.test(source), 'Unselected material on /' + route);
  for (const entry of entries.filter(entry => entry.fields.selected !== 'true')) {
    assert(!source.includes(entry.id) && !source.includes(entry.fields.title));
    if (entry.fields.pdf) assert(!source.includes(entry.fields.pdf));
  }
  for (const match of source.matchAll(/href="([^"]*)#([\w-]+)"/g)) {
    const target = match[1] ? match[1].replaceAll('/', '') : route;
    assert(html.get(target)?.includes('id="' + match[2] + '"'), 'Broken anchor ' + match[0]);
  }
}
assert.equal((html.get('about').match(/<time /g) || []).length, 3);
assert(html.get('demos').includes('id="demo-scene"'), 'Live experiment is present');
assert(!html.get('demos').includes('demo-card'), 'No duplicate gallery');
const fixture = parseBibliography('@article{test, title={A {nested} title}, author="A and B", year=2026, pdf={https://example.com/a}}');
assert.equal(fixture[0].fields.title, 'A {nested} title');
assert.throws(() => parseBibliography('@article{bad,title={unclosed'), /Unclosed/);
for (const file of await readdir(path.join(root, 'assets/studio'))) if (file.endsWith('.js')) execFileSync(process.execPath, ['--check', path.join(root, 'assets/studio', file)]);
for (const file of ['home.js', 'demos.js', 'pigment.js', 'site.js']) {
  const source = await readFile(path.join(output, 'assets/studio', file), 'utf8');
  for (const match of source.matchAll(/(?:from\s*|import\()['"]([.][^'"]+)['"]/g)) await access(path.resolve(output, 'assets/studio', match[1]));
}
console.log(`Verified ${routes.length} routes, ${selected.length} selected publications, ${media.filter(item => item.video).length} videos, ${links} local URLs, and browser module syntax/imports.`);
