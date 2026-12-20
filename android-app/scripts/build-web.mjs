// Copies the web app (repository root) into www/ for the Android build,
// plus Capacitor's browser runtime (registerPlugin) loaded before the app scripts.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const app = resolve(here, '..');
const root = resolve(app, '..');
const www = resolve(app, 'www');
rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });
for (const item of ['index.html', 'manifest.webmanifest', 'css', 'js', 'fonts', 'icons']) {
  cpSync(resolve(root, item), resolve(www, item), { recursive: true });
}
cpSync(resolve(app, 'node_modules/@capacitor/core/dist/capacitor.js'), resolve(www, 'js/capacitor.js'));
const indexPath = resolve(www, 'index.html');
const html = readFileSync(indexPath, 'utf8');
const tag = '<script src="js/config.js"></script>';
if (!html.includes(tag)) throw new Error('config.js script tag not found in index.html');
writeFileSync(indexPath, html.replace(tag, '<script src="js/capacitor.js"></script>\n  ' + tag));
console.log('Web app copied to', www);
