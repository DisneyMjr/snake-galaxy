// Prepares www/ for Cloudflare Workers assets and Capacitor sync.
import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

await mkdir('www', { recursive: true });
await copyFile('index.html', 'www/index.html');
try { await copyFile('privacy.html', 'www/privacy.html'); } catch {}
await writeFile('www/ads.txt', 'google.com, pub-5016396775817197, DIRECT, f08c47fec0942fa0\n');
console.log('Web game prepared in www/');

// Generate Android launcher icons from the Snake Galaxy logo (stored base64 in assets/logo.jpg).
try {
  if (existsSync('android/app/src/main/res') && existsSync('assets/logo.jpg')) {
    const { default: sharp } = await import('sharp');
    const logo = Buffer.from((await readFile('assets/logo.jpg', 'utf8')).trim(), 'base64');
    const densities = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
    for (const [density, size] of Object.entries(densities)) {
      const dir = `android/app/src/main/res/mipmap-${density}`;
      await mkdir(dir, { recursive: true });
      const icon = await sharp(logo).resize(size, size).png().toBuffer();
      await writeFile(`${dir}/ic_launcher.png`, icon);
      await writeFile(`${dir}/ic_launcher_round.png`, icon);
      const fg = Math.round(size * 2.25);
      await writeFile(`${dir}/ic_launcher_foreground.png`, await sharp(logo).resize(fg, fg).png().toBuffer());
    }
    console.log('Android launcher icons generated from logo.');
  }
} catch (error) {
  console.warn('Icon generation skipped:', error.message);
}
