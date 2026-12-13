// node scripts/build.mjs [发行版 HTML 路径] [输出 HTML 路径]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadData } from './data.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const args = process.argv.slice(2);
if (args.length > 2) throw Error('用法：npm run build -- [发行版 HTML 路径] [输出 HTML 路径]');
const source = resolve(args[0] || resolve(root, 'ECNU-Tour.html'));
const dest = resolve(args[1] || resolve(root, 'build/ECNU-Tour.html'));
if (!existsSync(source)) throw Error('请先从 GitHub Releases 下载 ECNU-Tour.html 并放入 web/，详见 web/README.md。');
if (source === dest) throw Error('请指定不同的输入与输出位置。');

const data = loadData(resolve(root, 'data'), source);
const { build } = await import('esbuild');
const result = await build({
  absWorkingDir: root,
  entryPoints: ['src/app.js'],
  bundle: true,
  minify: true,
  platform: 'browser',
  format: 'iife',
  legalComments: 'inline',
  write: false,
});
const license = read('node_modules/three/LICENSE');
const program = '/* ' + license + ' */\n' + result.outputFiles[0].text;
const html = read('src/index.html')
  .replace('/*STYLES*/', () => read('src/tour.css'))
  .replace('/*PROGRAM*/', () => program.replace(/<\/script/gi, '<\\/script'))
  .replace('/*DATASET*/', () => JSON.stringify(data).replaceAll('<', '\\u003c'));
mkdirSync(dirname(dest), { recursive: true });
writeFileSync(dest, html);
console.log(
  '已构建 %s，含 %d 张模型全景和 %d 个路线点。',
  dest,
  Object.keys(data.panos).length,
  data.route.length,
);
