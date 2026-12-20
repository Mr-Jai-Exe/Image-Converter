const sharp = require('../electron/node_modules/sharp');
const fs = require('fs');

const sizes = [1024, 512, 256, 128, 64, 32, 16];
const svg = fs.readFileSync('icon/icon.svg');

(async () => {
  for (const size of sizes) {
    await sharp(svg)
      .resize(size, size)
      .png()
      .toFile(`icon/icon-${size}.png`);
    console.log('wrote icon-' + size + '.png');
  }
})();
