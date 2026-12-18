import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const webDir = path.join(root, 'mobile', 'www');
await mkdir(path.join(webDir, 'assets', 'bgm'), { recursive: true });

for (const file of ['index.html', 'script.js', 'style.css', 'questions.json', 'questions-extra.json']) {
  await cp(path.join(root, file), path.join(webDir, file));
}
await cp(path.join(root, 'assets', 'bgm', 'SunsetWalk.ogg'), path.join(webDir, 'assets', 'bgm', 'SunsetWalk.ogg'));

const bridgePath = path.join(webDir, 'native-speech-bridge.js');
await build({
  entryPoints: [path.join(root, 'mobile', 'speech-bridge-entry.js')],
  outfile: bridgePath,
  bundle: true,
  format: 'iife',
  target: ['es2020'],
});

const indexPath = path.join(webDir, 'index.html');
const html = await readFile(indexPath, 'utf8');
const scriptTag = '<script src="script.js"></script>';
if (!html.includes(scriptTag)) throw new Error('Could not add native Android voice support to index.html.');
await writeFile(indexPath, html.replace(scriptTag, '<script src="native-speech-bridge.js"></script>\n    ' + scriptTag));
