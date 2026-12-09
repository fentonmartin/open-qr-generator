/**
 * Test runner: bundles tests/*.test.ts with esbuild (the QR library uses TypeScript
 * namespaces, which Node's built-in type stripping cannot run) and executes them with node:test.
 */
import { build } from 'esbuild';
import { readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = `${root}.test-build`;
const entries = readdirSync(`${root}tests`).filter((f) => f.endsWith('.test.ts')).map((f) => `${root}tests/${f}`);

rmSync(out, { recursive: true, force: true });
await build({ entryPoints: entries, outdir: out, bundle: true, platform: 'node', format: 'esm', outExtension: { '.js': '.mjs' }, logLevel: 'error' });
const files = readdirSync(out).filter((f) => f.endsWith('.test.mjs')).map((f) => `${out}/${f}`);
const r = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
rmSync(out, { recursive: true, force: true });
process.exit(r.status ?? 1);
