const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const sourcePath = 'C:/Users/FIVE STAR COMPUTER/.gemini/antigravity-ide/brain/b20c252a-8856-47bb-b3b5-8cabb387397b/.user_uploaded/media_1792278531599.png';
const outDir = path.join(__dirname, '..', 'public', 'images', 'branding');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

async function run() {
  console.log('Processing Mehfilo brand assets...');
  const image = sharp(sourcePath);
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;

  // Background sample at corners
  const bgR = 254, bgG = 253, bgB = 250;

  // Create alpha-matted RGBA buffer
  const rgbaBuffer = Buffer.alloc(width * height * 4);
  const darkRgbaBuffer = Buffer.alloc(width * height * 4);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const srcIdx = (y * width + x) * channels;
      const dstIdx = (y * width + x) * 4;

      const r = data[srcIdx];
      const g = data[srcIdx + 1];
      const b = data[srcIdx + 2];

      // Distance from background in normalized RGB
      const dr = (bgR - r) / 255;
      const dg = (bgG - g) / 255;
      const db = (bgB - b) / 255;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);

      // Soft threshold for clean edges without fringing
      let alpha = 0;
      if (dist > 0.03) {
        alpha = Math.min(255, Math.max(0, Math.round(((dist - 0.03) / 0.15) * 255)));
        if (dist > 0.18) alpha = 255;
      }

      if (alpha > 0) {
        // Unmultiply against background to remove white halo
        const aNorm = alpha / 255;
        const unmixedR = Math.min(255, Math.max(0, Math.round((r - bgR * (1 - aNorm)) / aNorm)));
        const unmixedG = Math.min(255, Math.max(0, Math.round((g - bgG * (1 - aNorm)) / aNorm)));
        const unmixedB = Math.min(255, Math.max(0, Math.round((b - bgB * (1 - aNorm)) / aNorm)));

        rgbaBuffer[dstIdx] = unmixedR;
        rgbaBuffer[dstIdx + 1] = unmixedG;
        rgbaBuffer[dstIdx + 2] = unmixedB;
        rgbaBuffer[dstIdx + 3] = alpha;

        // Dark mode version: transform deep emerald (#084c38) into ivory-gold (#FAF9F6 / #E6CA85)
        // Detect if color is emerald vs gold
        const isGold = unmixedR > 140 && unmixedG > 120 && unmixedB < 120;
        if (isGold) {
          // Warm gold remains radiant
          darkRgbaBuffer[dstIdx] = Math.min(255, unmixedR + 20);
          darkRgbaBuffer[dstIdx + 1] = Math.min(255, unmixedG + 20);
          darkRgbaBuffer[dstIdx + 2] = Math.min(255, unmixedB + 10);
        } else {
          // Emerald becomes crisp warm ivory with slight emerald tint
          darkRgbaBuffer[dstIdx] = 245;
          darkRgbaBuffer[dstIdx + 1] = 247;
          darkRgbaBuffer[dstIdx + 2] = 245;
        }
        darkRgbaBuffer[dstIdx + 3] = alpha;
      } else {
        rgbaBuffer[dstIdx] = 0;
        rgbaBuffer[dstIdx + 1] = 0;
        rgbaBuffer[dstIdx + 2] = 0;
        rgbaBuffer[dstIdx + 3] = 0;

        darkRgbaBuffer[dstIdx] = 0;
        darkRgbaBuffer[dstIdx + 1] = 0;
        darkRgbaBuffer[dstIdx + 2] = 0;
        darkRgbaBuffer[dstIdx + 3] = 0;
      }
    }
  }

  const transparentBase = sharp(rgbaBuffer, { raw: { width, height, channels: 4 } });
  const darkTransparentBase = sharp(darkRgbaBuffer, { raw: { width, height, channels: 4 } });

  // 1. Full logo trimmed
  await transparentBase
    .clone()
    .extract({ left: 195, top: 92, width: 635, height: 568 })
    .png()
    .toFile(path.join(outDir, 'mehfilo-logo-full.png'));
  console.log('Saved: mehfilo-logo-full.png');

  // 2. Monogram emblem only (square with equal padding)
  const emblemWidth = 325;
  const emblemHeight = 336;
  const emblemExtracted = await transparentBase
    .clone()
    .extract({ left: 350, top: 94, width: emblemWidth, height: emblemHeight })
    .png()
    .toBuffer();

  const darkEmblemExtracted = await darkTransparentBase
    .clone()
    .extract({ left: 350, top: 94, width: emblemWidth, height: emblemHeight })
    .png()
    .toBuffer();

  await sharp(emblemExtracted)
    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(outDir, 'mehfilo-logo-mark.png'));
  console.log('Saved: mehfilo-logo-mark.png');

  await sharp(darkEmblemExtracted)
    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(outDir, 'mehfilo-logo-mark-dark.png'));
  console.log('Saved: mehfilo-logo-mark-dark.png');

  // 3. Wordmark extracted
  const wordmarkExtracted = await transparentBase
    .clone()
    .extract({ left: 195, top: 450, width: 635, height: 160 })
    .png()
    .toBuffer();

  const darkWordmarkExtracted = await darkTransparentBase
    .clone()
    .extract({ left: 195, top: 450, width: 635, height: 160 })
    .png()
    .toBuffer();

  await sharp(wordmarkExtracted).png().toFile(path.join(outDir, 'mehfilo-wordmark.png'));
  console.log('Saved: mehfilo-wordmark.png');

  // 4. Horizontal composition: Emblem on left, Wordmark on right
  // Target composition: 480px width x 120px height
  // Emblem: 110x110 at (10, 5)
  // Wordmark: height 68px (proportional width ~ 270px) at (130, 26)
  const compWidth = 520;
  const compHeight = 130;

  const resizedEmblem = await sharp(emblemExtracted)
    .resize(115, 115, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  const resizedWordmark = await sharp(wordmarkExtracted)
    .resize(360, 90, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  await sharp({
    create: {
      width: compWidth,
      height: compHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([
      { input: resizedEmblem, left: 10, top: 8 },
      { input: resizedWordmark, left: 135, top: 20 },
    ])
    .png()
    .toFile(path.join(outDir, 'mehfilo-logo-horizontal.png'));
  console.log('Saved: mehfilo-logo-horizontal.png');

  // Dark horizontal version
  const darkResizedEmblem = await sharp(darkEmblemExtracted)
    .resize(115, 115, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  const darkResizedWordmark = await sharp(darkWordmarkExtracted)
    .resize(360, 90, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  await sharp({
    create: {
      width: compWidth,
      height: compHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([
      { input: darkResizedEmblem, left: 10, top: 8 },
      { input: darkResizedWordmark, left: 135, top: 20 },
    ])
    .png()
    .toFile(path.join(outDir, 'mehfilo-logo-horizontal-dark.png'));
  console.log('Saved: mehfilo-logo-horizontal-dark.png');

  // 5. Favicon and App Icons
  // Copy to public/ and src/app/
  const icon32 = await sharp(emblemExtracted).resize(32, 32).png().toBuffer();
  const icon48 = await sharp(emblemExtracted).resize(48, 48).png().toBuffer();
  const icon192 = await sharp(emblemExtracted).resize(192, 192).png().toBuffer();
  const icon512 = await sharp(emblemExtracted).resize(512, 512).png().toBuffer();

  // Save public/favicon.ico (PNG format 32x32 is recognized by all modern browsers as favicon)
  fs.writeFileSync(path.join(__dirname, '..', 'public', 'favicon.ico'), icon32);
  fs.writeFileSync(path.join(__dirname, '..', 'public', 'icon.png'), icon192);
  fs.writeFileSync(path.join(__dirname, '..', 'public', 'apple-icon.png'), icon192);

  // Also save in src/app/ so Next.js metadata routes find it immediately
  fs.writeFileSync(path.join(__dirname, '..', 'src', 'app', 'icon.png'), icon192);
  fs.writeFileSync(path.join(__dirname, '..', 'src', 'app', 'apple-icon.png'), icon192);
  fs.writeFileSync(path.join(__dirname, '..', 'src', 'app', 'favicon.ico'), icon32);

  console.log('Favicon and App Icons created in public/ and src/app/!');
}

run().catch((err) => {
  console.error('Error generating assets:', err);
  process.exit(1);
});
