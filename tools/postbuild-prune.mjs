// Prunes build-only devDependencies after frontend + server bundles are built
// when running in a Cloud Build / Cloud Run publish environment.
// Always a no-op inside the AI Studio dev sandbox so dev/test tools stay intact.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const isDevSandbox = Boolean(
  process.env.CONTROL_PLANE_API_DIR ||
  process.env.PLAYWRIGHT_BROWSERS_PATH,
);

const forcePrune = process.env.PRUNE_PROD_DEPS === '1';

if (isDevSandbox && !forcePrune) {
  process.exit(0);
}

const BUILD_ONLY_NODE_MODULES = [
  'firebase',
  '@firebase',
  'lucide-react',
  'typescript',
  '@typescript',
  'vite',
  '@vitejs',
  'rolldown',
  '@rolldown',
  'esbuild',
  '@esbuild',
  'tailwindcss',
  '@tailwindcss',
  'lightningcss',
  'lightningcss-linux-x64-gnu',
  '@fontsource',
  '@fontsource-variable',
  'react',
  'react-dom',
  'tsx',
  '@types',
  'csstype',
  'jiti',
  'eslint',
  '@eslint',
  '@eslint-community',
  '@typescript-eslint',
];

let pruned = false;
try {
  execFileSync('npm', ['prune', '--omit=dev', '--no-audit', '--no-fund'], {
    stdio: 'inherit',
  });
  pruned = true;
} catch {
  // Fallback when installed via bun or offline cache: remove build-only packages directly.
}

if (!pruned) {
  const nmDir = path.resolve('node_modules');
  for (const rel of BUILD_ONLY_NODE_MODULES) {
    const target = path.join(nmDir, rel);
    if (fs.existsSync(target)) {
      fs.rmSync(target, { recursive: true, force: true });
    }
  }
}

function stripMaps(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      stripMaps(full);
    } else if (entry.isFile() && entry.name.endsWith('.map')) {
      try {
        fs.unlinkSync(full);
      } catch {
        // Ignore read-only files.
      }
    }
  }
}

stripMaps(path.resolve('node_modules'));
