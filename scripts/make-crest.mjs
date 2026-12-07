import sharp from 'sharp';
// Usage: node scripts/make-crest.mjs src/assets/brand/logo-source.jpg src/assets/brand public
const [src, outDir, pubDir] = process.argv.slice(2);
const { data, info } = await sharp(src).greyscale().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
// White mark on black: luminance becomes alpha; colour is solid bone (#f4efe6).
const rgba = Buffer.alloc(w * h * 4);
let minX = w, minY = h, maxX = 0, maxY = 0;
for (let i = 0; i < w * h; i++) {
  const v = data[i];
  const a = v < 40 ? 0 : v > 215 ? 255 : Math.round(((v - 40) / 175) * 255);
  rgba[i*4] = 0xf4; rgba[i*4+1] = 0xef; rgba[i*4+2] = 0xe6; rgba[i*4+3] = a;
  if (a > 0) { const x = i % w, y = (i / w) | 0; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
}
const pad = 6;
const box = { left: Math.max(0, minX - pad), top: Math.max(0, minY - pad) };
box.width = Math.min(w, maxX + pad + 1) - box.left; box.height = Math.min(h, maxY + pad + 1) - box.top;
console.log('bbox', box);
const crest = sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).extract(box);
const buf = await crest.png().toBuffer();
await sharp(buf).png({ compressionLevel: 9 }).toFile(`${outDir}/crest.png`);
// Favicons: crest on iron square.
const icon = async (size, file, padFrac) => {
  const inner = Math.round(size * (1 - padFrac * 2));
  const mark = await sharp(buf).resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: '#0b0b0c' } })
    .composite([{ input: mark, gravity: 'center' }]).png({ compressionLevel: 9 }).toFile(`${pubDir}/${file}`);
};
await icon(32, 'favicon-32.png', 0.04);
await icon(180, 'apple-touch-icon.png', 0.1);

