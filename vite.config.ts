import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { execFile } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const showInFolderPlugin = (): Plugin => ({
  name: 'show-in-folder-plugin',
  configureServer(server) {
    server.middlewares.use('/api/show-in-folder', (req, res) => {
      const url = new URL(req.url || '', 'http://localhost');
      const filePath = url.searchParams.get('path');
      const fileName = url.searchParams.get('name') || (filePath ? path.basename(filePath) : '');

      res.setHeader('Content-Type', 'application/json');

      const openInFinder = (targetPath: string) => {
        execFile('open', ['-R', targetPath], (error) => {
          if (error) {
            console.error('[ShowInFolder] Error opening path in Finder:', error);
            res.statusCode = 500;
            res.end(JSON.stringify({ error: error.message }));
          } else {
            res.statusCode = 200;
            res.end(JSON.stringify({ success: true, path: targetPath }));
          }
        });
      };

      // 1. If absolute path provided and exists on disk
      if (filePath && filePath.startsWith('/') && fs.existsSync(filePath)) {
        return openInFinder(filePath);
      }

      // 2. If only fileName or relative path, search via macOS Spotlight (mdfind)
      if (fileName) {
        execFile('mdfind', ['-name', fileName], (err, stdout) => {
          if (err || !stdout.trim()) {
            res.statusCode = 404;
            res.end(JSON.stringify({ error: `Mac内でファイルが見つかりませんでした: ${fileName}` }));
            return;
          }

          const lines = stdout.split('\n').map(l => l.trim()).filter(l => l.length > 0);
          // Prefer exact basename match
          const exactMatches = lines.filter(l => path.basename(l) === fileName);
          const chosenPath = exactMatches.length > 0 ? exactMatches[0] : lines[0];

          if (chosenPath) {
            openInFinder(chosenPath);
          } else {
            res.statusCode = 404;
            res.end(JSON.stringify({ error: 'ファイルが見つかりませんでした' }));
          }
        });
        return;
      }

      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Missing path or name parameter' }));
    });
  },
});

// https://vitejs.dev/config/
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    showInFolderPlugin(),
  ],
  server: {
    port: 5173,
    open: false,
  },
});
