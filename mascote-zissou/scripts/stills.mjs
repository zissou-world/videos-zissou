// Quadros soltos para revisão: node scripts/stills.mjs out/stills 30,120,280
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition, openBrowser } from '@remotion/renderer';
import path from 'node:path'; import fs from 'node:fs';
const [outDir, list] = process.argv.slice(2); fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.js') });
const browserExecutable = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const chromiumOptions = { gl: 'swangle' };
const puppeteerInstance = await openBrowser('chrome', { browserExecutable, chromiumOptions });
const composition = await selectComposition({ serveUrl, id: process.env.COMP || 'Mascote', puppeteerInstance });
for (const f of list.split(',').map(Number)) {
  await renderStill({ composition, serveUrl, frame: f, output: path.join(outDir, `f_${String(f).padStart(4, '0')}.png`), puppeteerInstance, imageFormat: 'png' });
  console.log('still', f);
}
await puppeteerInstance.close({ silent: true });
