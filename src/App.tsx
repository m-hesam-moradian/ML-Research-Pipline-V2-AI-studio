import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  FileCode2,
  FileText,
  Folder,
  FolderOpen,
  Search,
  X,
} from 'lucide-react';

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

interface RepoTreeResponse {
  repoName: string;
  sourceUrl: string;
  localPath: string;
  stats: RepoStats;
  tree: TreeNode[];
}

interface FileResponse {
  path: string;
  name: string;
  ext: string;
  size: number;
  isBinary: boolean;
  content: string | null;
  lineCount: number;
}

interface SearchHit {
  path: string;
  matchType: 'filename' | 'content';
  line?: number;
  snippet?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function FileTreeItem({
  node,
  depth,
  selectedPath,
  expandedDirs,
  onToggleDir,
  onSelectFile,
}: {
  node: TreeNode;
  depth: number;
  selectedPath: string;
  expandedDirs: Set<string>;
  onToggleDir: (dirPath: string) => void;
  onSelectFile: (filePath: string) => void;
}) {
  const isDir = node.type === 'dir';
  const isExpanded = isDir && expandedDirs.has(node.path);
  const isSelected = !isDir && selectedPath === node.path;

  return (
    <div>
      <button
        type="button"
        onClick={() => (isDir ? onToggleDir(node.path) : onSelectFile(node.path))}
        style={{ paddingLeft: `${depth * 14 + 10}px` }}
        className={`w-full flex items-center gap-2 py-1.5 pr-3 text-left text-xs transition-colors ${
          isSelected
            ? 'bg-slate-900 text-white font-medium'
            : 'text-slate-700 hover:bg-slate-100'
        }`}
      >
        {isDir ? (
          <>
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            )}
            {isExpanded ? (
              <FolderOpen className="w-3.5 h-3.5 shrink-0 text-slate-500" />
            ) : (
              <Folder className="w-3.5 h-3.5 shrink-0 text-slate-500" />
            )}
          </>
        ) : (
          <>
            <span className="w-3.5 shrink-0" />
            {node.ext === '.py' ? (
              <FileCode2
                className={`w-3.5 h-3.5 shrink-0 ${
                  isSelected ? 'text-slate-300' : 'text-blue-600'
                }`}
              />
            ) : (
              <FileText
                className={`w-3.5 h-3.5 shrink-0 ${
                  isSelected ? 'text-slate-300' : 'text-slate-400'
                }`}
              />
            )}
          </>
        )}
        <span className="truncate font-mono">{node.name}</span>
      </button>

      {isDir && isExpanded && node.children && (
        <div>
          {node.children.map((child) => (
            <FileTreeItem
              key={child.path}
              node={child}
              depth={depth + 1}
              selectedPath={selectedPath}
              expandedDirs={expandedDirs}
              onToggleDir={onToggleDir}
              onSelectFile={onSelectFile}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [repoData, setRepoData] = useState<RepoTreeResponse | null>(null);
  const [treeLoading, setTreeLoading] = useState(true);
  const [treeError, setTreeError] = useState<string | null>(null);

  const [expandedDirs, setExpandedDirs] = useState<Set<string>>(
    () =>
      new Set([
        '.agents',
        '.agents/skills',
        '.agents/skills/ml-research-pipeline',
        'analysis',
        'data_manage',
        'model',
        'optimization',
      ])
  );
  const [selectedPath, setSelectedPath] = useState<string>('README.md');
  const [fileData, setFileData] = useState<FileResponse | null>(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setTreeLoading(true);
    fetch('/api/repo/tree')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load repository tree');
        return res.json() as Promise<RepoTreeResponse>;
      })
      .then((data) => {
        if (!active) return;
        setRepoData(data);
        setTreeError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setTreeError(err instanceof Error ? err.message : 'Unable to load repository');
      })
      .finally(() => {
        if (active) setTreeLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedPath) return;
    let active = true;
    setFileLoading(true);
    setFileError(null);

    fetch(`/api/repo/file?path=${encodeURIComponent(selectedPath)}`)
      .then((res) => {
        if (!res.ok) throw new Error('Unable to read selected file');
        return res.json() as Promise<FileResponse>;
      })
      .then((data) => {
        if (!active) return;
        setFileData(data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setFileError(err instanceof Error ? err.message : 'Error loading file');
      })
      .finally(() => {
        if (active) setFileLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedPath]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    let active = true;
    setSearching(true);
    const timer = window.setTimeout(() => {
      fetch(`/api/repo/search?q=${encodeURIComponent(trimmed)}`)
        .then((res) => res.json() as Promise<{ results: SearchHit[] }>)
        .then((data) => {
          if (active) setSearchResults(data.results || []);
        })
        .catch(() => {
          if (active) setSearchResults([]);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [searchQuery]);

  const lines = useMemo(() => {
    if (!fileData?.content) return [];
    return fileData.content.split('\n');
  }, [fileData]);

  const handleToggleDir = (dirPath: string) => {
    setExpandedDirs((prev) => {
      const next = new Set(prev);
      if (next.has(dirPath)) next.delete(dirPath);
      else next.add(dirPath);
      return next;
    });
  };

  const handleSelectFile = (filePath: string) => {
    setSelectedPath(filePath);
    const parts = filePath.split('/');
    if (parts.length > 1) {
      setExpandedDirs((prev) => {
        const next = new Set(prev);
        let acc = '';
        for (let i = 0; i < parts.length - 1; i += 1) {
          acc = acc ? `${acc}/${parts[i]}` : parts[i];
          next.add(acc);
        }
        return next;
      });
    }
  };

  const handleCopy = async () => {
    if (!fileData?.content) return;
    try {
      await navigator.clipboard.writeText(fileData.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard errors in restricted frames
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            ML-Research-Pipline-V2
          </span>
          <span className="text-slate-300" aria-hidden="true">
            /
          </span>
          <span className="text-xs font-mono text-slate-500 truncate">
            {selectedPath}
          </span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {repoData && (
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 tabular-nums whitespace-nowrap">
              <span>{repoData.stats.totalFiles} files</span>
              <span aria-hidden="true">·</span>
              <span>{repoData.stats.pythonFiles} Python scripts</span>
              <span aria-hidden="true">·</span>
              <span>{formatBytes(repoData.stats.totalBytes)}</span>
            </div>
          )}

          {fileData && (
            <a
              href={`/api/repo/raw?path=${encodeURIComponent(fileData.path)}&download=1`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download File
            </a>
          )}
        </div>
      </header>

      <div className="flex-1 flex min-h-0 h-[calc(100vh-3.5rem)]">
        <aside className="w-72 shrink-0 bg-white border-r border-slate-200 flex flex-col min-h-0">
          <div className="p-3 border-b border-slate-200">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cloned files..."
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto py-2">
            {searchQuery.trim().length >= 2 ? (
              <div>
                <div className="px-3 pb-2 text-xs text-slate-500">
                  {searching
                    ? 'Searching repository...'
                    : `${searchResults.length} match${searchResults.length === 1 ? '' : 'es'}`}
                </div>
                {!searching && searchResults.length === 0 && (
                  <div className="px-3 py-4 text-xs text-slate-500">
                    No files or lines matched "{searchQuery.trim()}".
                  </div>
                )}
                {searchResults.map((hit) => (
                  <button
                    key={`${hit.path}-${hit.line ?? 0}`}
                    type="button"
                    onClick={() => handleSelectFile(hit.path)}
                    className={`w-full px-3 py-2 text-left border-b border-slate-100 transition-colors ${
                      selectedPath === hit.path
                        ? 'bg-slate-900 text-white'
                        : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="font-mono text-xs truncate">{hit.path}</div>
                    {hit.snippet && (
                      <div
                        className={`font-mono text-[11px] truncate mt-0.5 ${
                          selectedPath === hit.path ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        L{hit.line}: {hit.snippet}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            ) : treeLoading ? (
              <div className="px-4 py-3 text-xs text-slate-500">
                Loading cloned directory tree...
              </div>
            ) : treeError ? (
              <div className="px-4 py-3 text-xs text-red-600">{treeError}</div>
            ) : (
              repoData?.tree.map((node) => (
                <FileTreeItem
                  key={node.path}
                  node={node}
                  depth={0}
                  selectedPath={selectedPath}
                  expandedDirs={expandedDirs}
                  onToggleDir={handleToggleDir}
                  onSelectFile={handleSelectFile}
                />
              ))
            )}
          </div>
        </aside>

        <main className="flex-1 flex flex-col min-w-0 bg-slate-50">
          <div className="h-11 shrink-0 bg-white border-b border-slate-200 px-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0 text-xs text-slate-600 tabular-nums">
              <span className="font-mono font-medium text-slate-900 truncate">
                {fileData?.path || selectedPath}
              </span>
              {fileData && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">{formatBytes(fileData.size)}</span>
                  {!fileData.isBinary && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="whitespace-nowrap">
                        {fileData.lineCount} lines
                      </span>
                    </>
                  )}
                </>
              )}
            </div>

            {fileData && !fileData.isBinary && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
            )}
          </div>

          <div className="flex-1 overflow-auto">
            {fileLoading ? (
              <div className="p-6 text-xs text-slate-500">Loading file contents...</div>
            ) : fileError ? (
              <div className="p-6 text-xs text-red-600">{fileError}</div>
            ) : fileData?.isBinary ? (
              <div className="p-8 max-w-xl">
                <h2 className="text-base font-semibold text-slate-900">
                  {fileData.name}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Binary asset ({fileData.ext || 'file'} · {formatBytes(fileData.size)}).
                  Download or open the file directly from the cloned repository.
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <a
                    href={`/api/repo/raw?path=${encodeURIComponent(fileData.path)}&download=1`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download {fileData.name}
                  </a>
                </div>
              </div>
            ) : fileData ? (
              <div className="bg-white min-h-full">
                <table className="w-full border-collapse font-mono text-xs leading-5">
                  <tbody>
                    {lines.map((line, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="w-12 select-none text-right pr-4 pl-3 py-0.5 text-slate-400 border-r border-slate-100 tabular-nums align-top">
                          {idx + 1}
                        </td>
                        <td className="pl-4 pr-6 py-0.5 whitespace-pre text-slate-800 align-top">
                          {line || ' '}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        </main>
      </div>
    </div>
  );
}
