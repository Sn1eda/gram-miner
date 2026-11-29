import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const backendRoot = resolve(webRoot, process.env.BACKEND_DIR ?? '../../gram-miner-backend');

/** Shared modules vendored from the backend: the HTTP contract and the mass formatting rules. */
const FILES = [
  { name: 'contracts.ts', allowedImports: /from ['"](?!zod['"])/ },
  { name: 'units.ts', allowedImports: /\bfrom ['"]/ },
];

for (const { name, allowedImports } of FILES) {
  const source = resolve(backendRoot, 'packages/core/src', name);
  const target = resolve(webRoot, 'src/shared', name);
  const contents = await readFile(source, 'utf8').catch((error) => {
    console.error(`Cannot read ${source}. Set BACKEND_DIR to the gram-miner-backend checkout.`);
    throw error;
  });
  if (allowedImports.test(contents)) {
    throw new Error(`${name} has imports the web app cannot resolve; keep it dependency-free`);
  }
  const header = `// generated from gram-miner-backend/packages/core/src/${name} — run \`pnpm sync:contracts\`, do not edit\n`;
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, header + contents);
  console.log(`Synced ${source} -> ${target}`);
}
