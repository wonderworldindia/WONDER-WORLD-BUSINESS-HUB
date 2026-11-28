import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const V3_DIR = path.resolve(__dirname, 'businesses/vansh-cuisine-360-v3');
const V4_DIR = path.resolve(__dirname, 'businesses/vansh-cuisine-360-v4');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function resolveStaticAsset(reqPath: string): string | null {
  let cleanPath = reqPath.split('?')[0];
  let baseDir = V4_DIR;
  if (cleanPath.startsWith('/businesses/vansh-cuisine-360-v3')) {
    baseDir = V3_DIR;
    cleanPath = cleanPath.slice('/businesses/vansh-cuisine-360-v3'.length) || '/';
  } else if (cleanPath.startsWith('/businesses/vansh-cuisine-360-v4')) {
    cleanPath = cleanPath.slice('/businesses/vansh-cuisine-360-v4'.length) || '/';
  }
  if (cleanPath === '/' || cleanPath === '') {
    cleanPath = '/index.html';
  }
  const candidate = path.resolve(baseDir, '.' + cleanPath);
  if (!candidate.startsWith(baseDir + path.sep)) {
    return null;
  }
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }
  return null;
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Serve businesses/vansh-cuisine-360-v3 directly in dev preview and copy into dist on build
      {
        name: 'serve-vansh-cuisine-360-v3',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) {
              return next();
            }
            const filePath = resolveStaticAsset(req.url);
            if (!filePath) {
              return next();
            }
            const ext = path.extname(filePath).toLowerCase();
            const isManifest = path.basename(filePath) === 'manifest.json';
            const contentType = isManifest
              ? 'application/manifest+json; charset=utf-8'
              : MIME_TYPES[ext] || 'application/octet-stream';
            res.setHeader('Content-Type', contentType);
            if (path.basename(filePath) === 'service-worker.js') {
              res.setHeader('Service-Worker-Allowed', '/');
              res.setHeader('Cache-Control', 'no-cache');
            }
            if (req.method === 'HEAD') {
              res.statusCode = 200;
              res.end();
              return;
            }
            fs.createReadStream(filePath).pipe(res);
          });
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          if (fs.existsSync(distDir) && fs.existsSync(V3_DIR)) {
            fs.cpSync(V3_DIR, distDir, {recursive: true, force: true});
            const nestedV3 = path.resolve(distDir, 'businesses/vansh-cuisine-360-v3');
            fs.mkdirSync(nestedV3, {recursive: true});
            fs.cpSync(V3_DIR, nestedV3, {recursive: true, force: true});
          }
          if (fs.existsSync(distDir) && fs.existsSync(V4_DIR)) {
            const nestedV4 = path.resolve(distDir, 'businesses/vansh-cuisine-360-v4');
            fs.mkdirSync(nestedV4, {recursive: true});
            fs.cpSync(V4_DIR, nestedV4, {recursive: true, force: true});
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs still resolve
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
