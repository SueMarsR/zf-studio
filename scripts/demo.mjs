import { mkdir, writeFile } from 'node:fs/promises';
import { buildDemo } from './build-page.mjs';

const html = await buildDemo();
await mkdir('dist', { recursive: true });
await writeFile('dist/adapter-demo.html', html);
console.log('Built dist/adapter-demo.html');
