// 与网页构建共用 esbuild，让 Node 能直接读取路线 JSON 与 Three.js 模块。
import { build } from '../../../web/node_modules/esbuild/lib/main.js';
import { mkdirSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

if (process.argv.length !== 3) throw Error('用法：node emit.mjs 新输出目录');
const dest = path.resolve(process.argv[2]);
mkdirSync(dest);
const outfile = path.join(dest, 'sample.mjs');
await build({
  entryPoints: [fileURLToPath(new URL('sample.mjs', import.meta.url))],
  bundle: true, format: 'esm', platform: 'node', outfile
});
try {
  await import(pathToFileURL(outfile).href);
} finally {
  unlinkSync(outfile);
}
