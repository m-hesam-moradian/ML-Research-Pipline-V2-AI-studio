import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REPO_ROOT = path.resolve(__dirname, 'ML-Research-Pipline-V2');
const PORT = Number(process.env.PORT) || 3000;

interface TreeNode {
  name: string;
  path: string;
  type: 'dir' | 'file';
  size?: number;
  ext?: string;
  children?: TreeNode[];
}

interface RepoStats {
  totalFiles: number;
  pythonFiles: number;
  totalBytes: number;
  categories: Record<string, number>;
}

const BINARY_EXTENSIONS = new Set([
  '.pdf',
  '.xlsx',
  '.xls',
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.zip',
  '.pyc',
]);

function resolveSafeRepoPath(relPath: string): string | null {
  if (typeof relPath !== 'string' || relPath.trim() === '') {
    return null;
  }
  const normalized = relPath.replace(/^\/+/, '');
  const fullPath = path.resolve(REPO_ROOT, normalized);
  if (!fullPath.startsWith(REPO_ROOT + path.sep) && fullPath !== REPO_ROOT) {
    return null;
  }
  return fullPath;
}

function classifyCategory(relPath: string): string {
  const first = relPath.split('/')[0];
  if (first === 'data_manage') return 'data_manage';
  if (first === 'analysis') return 'analysis';
  if (first === 'model') return 'model';
  if (first === 'optimization') return 'optimization';
  if (first === 'codes') return 'codes';
  if (first === 'Resources') return 'Resources';
  if (first === 'data') return 'data';
  if (first === 'scratch') return 'scratch';
  return 'root';
}

function buildTree(
  dir: string,
  relPrefix: string,
  stats: RepoStats
): TreeNode[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const nodes: TreeNode[] = [];

  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === '__pycache__' || entry.name === '.DS_Store') {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    const relPath = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      const children = buildTree(fullPath, relPath, stats);
      nodes.push({
        name: entry.name,
        path: relPath,
        type: 'dir',
        children,
      });
    } else if (entry.isFile()) {
      const stat = fs.statSync(fullPath);
      const ext = path.extname(entry.name).toLowerCase();
      stats.totalFiles += 1;
      stats.totalBytes += stat.size;
      if (ext === '.py') stats.pythonFiles += 1;
      const cat = classifyCategory(relPath);
      stats.categories[cat] = (stats.categories[cat] || 0) + 1;

      nodes.push({
        name: entry.name,
        path: relPath,
        type: 'file',
        size: stat.size,
        ext,
      });
    }
  }

  nodes.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return nodes;
}

function walkFiles(dir: string, relPrefix: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === '__pycache__' || entry.name === '.DS_Store') {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    const relPath = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      walkFiles(fullPath, relPath, acc);
    } else if (entry.isFile()) {
      acc.push(relPath);
    }
  }
  return acc;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/repo/tree', (_req: Request, res: Response) => {
    try {
      const stats: RepoStats = {
        totalFiles: 0,
        pythonFiles: 0,
        totalBytes: 0,
        categories: {},
      };
      const tree = buildTree(REPO_ROOT, '', stats);
      res.json({
        repoName: 'ML-Research-Pipline-V2',
        sourceUrl: 'https://github.com/m-hesam-moradian/ML-Research-Pipline-V2',
        localPath: 'ML-Research-Pipline-V2',
        stats,
        tree,
      });
    } catch (err) {
      res.status(500).json({ error: 'Failed to scan cloned repository' });
    }
  });

  app.get('/api/repo/file', (req: Request, res: Response) => {
    const relPath = String(req.query.path || '');
    const safePath = resolveSafeRepoPath(relPath);
    if (!safePath || !fs.existsSync(safePath) || !fs.statSync(safePath).isFile()) {
      res.status(404).json({ error: 'File not found in cloned repository' });
      return;
    }

    const stat = fs.statSync(safePath);
    const ext = path.extname(safePath).toLowerCase();
    const isBinary = BINARY_EXTENSIONS.has(ext);

    if (isBinary) {
      res.json({
        path: relPath,
        name: path.basename(safePath),
        ext,
        size: stat.size,
        isBinary: true,
        content: null,
        lineCount: 0,
      });
      return;
    }

    try {
      const raw = fs.readFileSync(safePath, 'utf-8');
      const lines = raw.split('\n');
      res.json({
        path: relPath,
        name: path.basename(safePath),
        ext,
        size: stat.size,
        isBinary: false,
        content: raw,
        lineCount: lines.length,
      });
    } catch {
      res.status(500).json({ error: 'Unable to read file content' });
    }
  });

  app.get('/api/repo/raw', (req: Request, res: Response) => {
    const relPath = String(req.query.path || '');
    const safePath = resolveSafeRepoPath(relPath);
    if (!safePath || !fs.existsSync(safePath) || !fs.statSync(safePath).isFile()) {
      res.status(404).send('File not found');
      return;
    }
    const download = req.query.download === '1';
    if (download) {
      res.download(safePath, path.basename(safePath));
    } else {
      res.sendFile(safePath);
    }
  });

  app.get('/api/repo/search', (req: Request, res: Response) => {
    const query = String(req.query.q || '').trim().toLowerCase();
    if (!query || query.length < 2) {
      res.json({ results: [] });
      return;
    }

    const files = walkFiles(REPO_ROOT, '');
    const results: Array<{
      path: string;
      matchType: 'filename' | 'content';
      line?: number;
      snippet?: string;
    }> = [];

    for (const relPath of files) {
      if (results.length >= 60) break;
      const ext = path.extname(relPath).toLowerCase();
      if (relPath.toLowerCase().includes(query)) {
        results.push({ path: relPath, matchType: 'filename' });
        continue;
      }
      if (BINARY_EXTENSIONS.has(ext)) continue;

      const fullPath = path.resolve(REPO_ROOT, relPath);
      try {
        const stat = fs.statSync(fullPath);
        if (stat.size > 300_000) continue;
        const text = fs.readFileSync(fullPath, 'utf-8');
        const idx = text.toLowerCase().indexOf(query);
        if (idx !== -1) {
          const before = text.slice(0, idx);
          const lineNum = before.split('\n').length;
          const lineText = text.split('\n')[lineNum - 1]?.trim().slice(0, 140) || '';
          results.push({
            path: relPath,
            matchType: 'content',
            line: lineNum,
            snippet: lineText,
          });
        }
      } catch {
        // Ignore unreadable files
      }
    }

    res.json({ results });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (isProd && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ML Research Pipeline V2 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
