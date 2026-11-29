// The README's pictures: the gallery is a grid of sixteen, every picture it names exists and is as large as it says,
// each has an alternative text long enough to stand in for it and a link that opens its lens in the page, every mention of
// the Guide is a link to it, and the animation of the tutorial is there and opens on a title card.  Run:  node tests/readme.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), md = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
const a = md.indexOf('## 🖼️ Gallery'), b = md.indexOf('\n## ', a + 5);
assert.ok(a >= 0 && b > a, 'the README has no Gallery section');
const sec = md.slice(a, b), rows = sec.match(/<tr>\s*(?:<td[\s\S]*?<\/td>\s*){4}<\/tr>/g) || [];
assert.strictEqual(rows.length, 4, 'the gallery is not four rows of four');
const imgs = [...sec.matchAll(/<a href="([^"]+)"><img src="([^"]+)" width="100%" alt="([^"]*)"><\/a>/g)];
assert.strictEqual(imgs.length, 16, 'the gallery does not have sixteen pictures');
const alts = new Set();
for (const [, href, src, alt] of imgs) {
  assert.strictEqual(href, src, 'a picture does not open itself at full size: ' + src);
  assert.ok(/^docs\/gallery\/[a-z-]+\.png$/.test(src) && fs.existsSync(path.join(ROOT, src)), 'missing picture: ' + src);
  const png = fs.readFileSync(path.join(ROOT, src));
  assert.ok(png.slice(1, 4).toString() === 'PNG' && png.readUInt32BE(16) === 1600 && png.readUInt32BE(20) === 1200, src + ' is not a 1600 x 1200 PNG');
  assert.ok(alt.length >= 300 && /\d/.test(alt) && !/^(image|picture|screenshot) of/i.test(alt), 'the alternative text of ' + src + ' is too thin to stand in for the picture');
  alts.add(alt);
}
assert.strictEqual(alts.size, 16, 'two pictures share one alternative text');
const used = new Set(imgs.map(m => path.basename(m[2])));
for (const f of fs.readdirSync(path.join(ROOT, 'docs', 'gallery'))) assert.ok(used.has(f), 'docs/gallery/' + f + ' is not in the README');
// links into the page: the line under each picture opens a lens that exists, the lens names in the tables do too, and no mention of the Guide is left bare
const BASE = 'https://benmarwick.github.io/topic-and-emphasis/', slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const guide = JSON.parse(fs.readFileSync(path.join(ROOT, 'mcp', 'guide.json'), 'utf8')), lenses = (guide.lenses || guide).map(l => slug(l.name || l.n));
const isLens = h => lenses.some(s => h === s || h.startsWith(s + '-'));
const under = [...sec.matchAll(/<\/b><br><sub><a href="([^"]+)">[^<]+<\/a><\/sub>/g)].map(m => m[1]);
assert.strictEqual(under.length, 16, 'a picture in the gallery has no link to its lens');
const hashes = [...md.matchAll(/\]\(https:\/\/benmarwick\.github\.io\/topic-and-emphasis\/#([a-z0-9-]+)\)/g)].map(m => m[1]).concat(under.map(u => { assert.ok(u.startsWith(BASE + '#'), 'a gallery link does not go to the page: ' + u); return u.slice(BASE.length + 1); }));
for (const h of hashes) assert.ok(h === 'guide' || /^guide-(teach|how|pics|valid)$/.test(h) || (h.startsWith('lens-') && isLens(h.slice(5))) || (h.startsWith('guide-') && isLens(h.slice(6))), 'a link names no lens: #' + h);
for (const s of lenses) assert.ok(hashes.includes('lens-' + s), 'the Feature Reference does not link the lens ' + s);
const ui = fs.readFileSync(path.join(ROOT, 'src', 'ui.js'), 'utf8');
assert.ok(/function hashDeep\(\)/.test(ui) && ui.includes("/^#guide(?:-([a-z0-9-]+))?$/") && ui.includes("/^#lens-([a-z0-9-]+)$/"), 'the page does not read links to a lens or to the Guide');
const bare = md.replace(/alt="[^"]*"/g, '').replace(/\[[^\]]*\]\([^)]*\)/g, '').replace(/<a [^>]*>[\s\S]*?<\/a>/g, '').match(/.{0,30}\bGuide\b(?!d).{0,20}/g);
assert.ok(!bare, 'a mention of the Guide is not a link: ' + (bare || []).join(' | '));
// the animation: present, a GIF, and described
const gif = md.match(/!\[([^\]]+)\]\(docs\/tutorial\.gif\)/);
assert.ok(gif && gif[1].length > 40 && /title card/.test(gif[1]), 'the tutorial animation has no description, or the description leaves out its title card');
const g = fs.readFileSync(path.join(ROOT, 'docs', 'tutorial.gif'));
assert.ok(g.slice(0, 3).toString() === 'GIF' && g.readUInt16LE(6) === 1280 && g.readUInt16LE(8) === 800, 'docs/tutorial.gif is not a 1280 x 800 GIF');
// every step of the tutorial stays up for three seconds or more: frames come in pairs, one pair for each step
const delays = [];
for (let i = 0; i < g.length - 8; i++) if (g[i] === 0x21 && g[i + 1] === 0xF9 && g[i + 2] === 4 && g[i + 7] === 0) delays.push(g.readUInt16LE(i + 4) / 100);
const real = delays.filter(d => d > 0.1), steps = [];
assert.ok(real[0] >= 3 && real[0] <= 4, 'the tutorial animation does not open on a title card of three to four seconds: ' + real[0]);
for (let i = 1; i + 1 < real.length; i += 2) steps.push(real[i] + real[i + 1]);
assert.ok(steps.length >= 20 && Math.min(...steps) >= 3, 'a step of the tutorial animation is on screen for less than three seconds: ' + Math.min(...steps));
console.log('readme: gallery of 16 pictures at 1600 x 1200, alternative texts of ' + Math.min(...[...alts].map(s => s.length)) + ' characters or more; ' + hashes.length + ' links into the page; tutorial animation with a title card of ' + real[0].toFixed(1) + ' s and ' + steps.length + ' steps, shortest ' + Math.min(...steps).toFixed(1) + ' s');
