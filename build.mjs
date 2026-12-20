import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
function word(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  let crc = -1;
  for (const b of input) {
    crc ^= b;
    for (let i = 0; i < 8; i++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return Buffer.concat([word(data.length), input, word(crc ^ -1)]);
}
function badge() {
  const pix = [
    '....nnnnnnnn....',
    '..nnssssssssnn..',
    '.nsssssnnsssssn.',
    'nsssssnrrnsssssn',
    'nssssnrrrrnsswwn',
    'nssssnnnnnnssssn',
    'nssssnyyyynssssn',
    'nsssnnnnnnnnsssn',
    'nssssnwwwwnssssn',
    'nssssnrrrrnssssn',
    'nsssnrrrrrrnsssn',
    'nsssnwwnnwwnsssn',
    'nbbbnwwnnwwnbbbn',
    '.nttttttttttttn.',
    '..nnnbbbbbnnnn..',
    '.....nnnnn......',
  ];
  const colors = {
    '.': '00000000',
    n: '172f46ff',
    s: '95ddedff',
    w: 'fffbe4ff',
    r: 'fa653eff',
    t: '32acabff',
    y: 'ffde70ff',
    b: '286f97ff',
  };
  const data = Buffer.alloc(64 * (1 + 64 * 4));
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++)
      Buffer.from(colors[pix[y >> 2][x >> 2]], 'hex').copy(data, 257 * y + 1 + x * 4);
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([word(64), word(64), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
const png = badge();
const hdr = Buffer.from([0, 0, 1, 0, 1, 0, 64, 64, 0, 0, 1, 0, 32, 0, 0, 0, 0, 0, 22, 0, 0, 0]);
hdr.writeUInt32LE(png.length, 14);
mkdirSync('artifacts', { recursive: true });
mkdirSync('docs', { recursive: true });
writeFileSync('artifacts/icon.ico', Buffer.concat([hdr, png]));
const load = (p) => readFileSync(p, 'utf8').replaceAll('\r\n', '\n').trimEnd();
async function bundle(p) {
  return (
    await build({
      entryPoints: [p],
      bundle: true,
      minify: true,
      write: false,
      target: 'es2020',
      legalComments: 'none',
    })
  ).outputFiles[0].text;
}
const script = await bundle('src/app.js'),
  css = await bundle('src/style.css');
if (/<\/script/i.test(script)) throw Error('Script end tag');
const lic = load('node_modules/gifenc/LICENSE.md');
const html = load('src/shell.html')
  .replaceAll('ICON_B64', png.toString('base64'))
  .replace('/* STYLE */', () => css)
  .replace('/* SCRIPT */', () => '/* gifenc\n' + lic + '\n*/\n' + script);
writeFileSync('docs/index.html', html + '\n');
writeFileSync('artifacts/gifenc-LICENSE.txt', lic + '\n');
console.log('Built DeskHarbor', Buffer.byteLength(html), 'bytes');
