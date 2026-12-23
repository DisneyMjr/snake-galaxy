// Prepares www/ for Cloudflare Workers assets and Capacitor sync.
import { mkdir, copyFile } from 'node:fs/promises';

await mkdir('www', { recursive: true });
await copyFile('index.html', 'www/index.html');
console.log('Web game prepared in www/');
