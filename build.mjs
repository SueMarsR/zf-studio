import { buildPage, buildDemo } from './scripts/build-page.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { watch } from 'node:fs';
async function bundle() {
  const page = await buildPage();
  await mkdir('dist', { recursive: true });
  await writeFile('dist/index.html', page);
  console.log('Built dist/index.html');
  return page;
}
let page = await bundle();
if (process.argv.includes('--serve')) {
  watch('src', { recursive: true }, async () => {
    try {
      page = await bundle();
    } catch (err) {
      console.error(err.message);
    }
  });
  const port = Number(process.env.PORT) || 4173;
  createServer(async (request, response) => {
    const path = request.url.split('?')[0];
    if (!['/', '/index.html', '/adapter-demo.html'].includes(path)) return response.writeHead(404).end();
    try {
      const content = path === '/adapter-demo.html' ? await buildDemo() : page;
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      response.end(content);
    } catch (error) {
      console.error(error.message);
      response.writeHead(500).end('Cannot build preview');
    }
  }).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
}
