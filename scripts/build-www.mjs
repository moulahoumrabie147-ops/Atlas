// Copie le site dans www/, le dossier que Capacitor embarque dans les applications Android et iPhone.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
const files = ['index.html', 'confidentialite.html', 'manifest.webmanifest', 'css', 'js', 'icons', 'img', 'vendeur', 'admin'];
rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of files) cpSync(f, 'www/' + f, { recursive: true });
console.log('www/ prêt :', files.join(', '));
