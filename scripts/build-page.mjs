import { build } from 'esbuild';
import { readFile, readdir } from 'node:fs/promises';
import { createInventory } from '../src/gear/registry.js';
import { factory } from '../src/gear/mount.js';

async function readParts(directory) {
  const names = (await readdir(directory)).filter((n) => n.endsWith('.json')).sort();
  return Promise.all(
    names.map(async (name) => {
      const path = directory + '/' + name;
      try {
        return JSON.parse(await readFile(path, 'utf8'));
      } catch (err) {
        throw new Error(path + ' · ' + err.message);
      }
    })
  );
}
export async function readGear(root = 'src/gear') {
  const [lenses, adapters] = await Promise.all([
    readParts(root + '/lenses'),
    readParts(root + '/adapters'),
  ]);
  return { lenses, adapters };
}

export async function buildPage(gear) {
  const inventory = createInventory(gear ?? (await readGear()));
  for (const spec of inventory.lenses) factory(spec, 'lens');
  for (const spec of inventory.adapters) factory(spec, 'adapter');
  const [js, css, html, threeLicense, license] = await Promise.all([
    build({
      entryPoints: ['src/app.js'],
      bundle: true,
      minify: true,
      write: false,
      target: 'es2020',
      legalComments: 'none',
      plugins: [
        {
          name: 'equipment',
          setup(ctx) {
            ctx.onResolve({ filter: /^zf:gear$/ }, () => ({ path: 'inventory', namespace: 'equipment' }));
            ctx.onLoad({ filter: /.*/, namespace: 'equipment' }, () => ({
              contents: JSON.stringify(inventory),
              loader: 'json',
            }));
          },
        },
      ],
    }),
    readFile('src/style.css', 'utf8'),
    readFile('src/index.html', 'utf8'),
    readFile('node_modules/three/LICENSE', 'utf8'),
    readFile('LICENSE', 'utf8'),
  ]);
  const code = js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  return html
    .replace('/* styles */', () => css)
    .replace('/* bundle */', () => code)
    .replace('<!-- licenses -->', () => `<!--\n${license}\nThree.js\n${threeLicense}\n-->`);
}

// Keep fictional samples in a separate page, outside the default selection.
export async function buildDemo() {
  const demo = await readGear('examples');
  const gear = await readGear();
  const html = await buildPage({
    lenses: [...demo.lenses, ...gear.lenses],
    adapters: [...demo.adapters, ...gear.adapters],
  });
  return html.replace('<title>Zf Studio', '<title>转接示例 · Zf Studio');
}
