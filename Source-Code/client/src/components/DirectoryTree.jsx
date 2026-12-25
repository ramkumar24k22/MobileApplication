import React, { useState, useMemo } from 'react';
import {
  Folder,
  FolderOpen,
  FileCode2,
  FileText,
  ChevronRight,
  ChevronDown,
  Search,
  ExternalLink,
  Sparkles,
  Eye,
  Loader2,
  AlertTriangle,
  FolderTree,
} from 'lucide-react';
import {
  buildDirectoryTree,
  getEntryExplanation,
  formatFileSize,
} from '../utils/repoExplanations.js';
import { fetchRepositoryFile } from '../api/client.js';

function getFileIcon(name = '') {
  const lower = name.toLowerCase();
  if (lower.endsWith('.md') || lower === 'license' || lower.endsWith('.txt')) {
    return FileText;
  }
  return FileCode2;
}

function TreeNode({
  node,
  depth,
  expandedPaths,
  selectedPath,
  onToggleDir,
  onSelectEntry,
}) {
  const isDir = node.type === 'dir';
  const isExpanded = expandedPaths.has(node.path);
  const isSelected = selectedPath === node.path;
  const info = getEntryExplanation(node.path, node.type);
  const FileIcon = getFileIcon(node.name);

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          onSelectEntry(node);
          if (isDir) onToggleDir(node.path);
        }}
        style={{ paddingLeft: `${depth * 14 + 10}px` }}
        className={`w-full flex items-center justify-between gap-2 pr-3 py-1.5 text-left text-xs transition-colors rounded-sm ${
          isSelected
            ? 'bg-[#1f6feb]/20 text-[#e6edf3] border-l-2 border-[#58a6ff]'
            : 'text-[#c9d1d9] hover:bg-[#161b22] border-l-2 border-transparent'
        }`}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          {isDir ? (
            isExpanded ? (
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#8b949e]" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#8b949e]" />
            )
          ) : (
            <span className="w-3.5 shrink-0" />
          )}

          {isDir ? (
            isExpanded ? (
              <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#58a6ff]" />
            ) : (
              <Folder className="h-3.5 w-3.5 shrink-0 text-[#58a6ff]" />
            )
          ) : (
            <FileIcon className="h-3.5 w-3.5 shrink-0 text-[#8b949e]" />
          )}

          <span className="font-mono truncate">{node.name}</span>

          {info.important && (
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#3fb950] shrink-0"
              title={`${info.category}: beginner-friendly tip available`}
            />
          )}
        </span>

        {!isDir && node.size !== null && (
          <span className="font-mono text-[10px] text-[#6e7681] shrink-0">
            {formatFileSize(node.size)}
          </span>
        )}
      </button>

      {isDir && isExpanded && node.children?.length > 0 && (
        <div>
          {node.children.map((child) => (
            <TreeNode
              key={child.path}
              node={child}
              depth={depth + 1}
              expandedPaths={expandedPaths}
              selectedPath={selectedPath}
              onToggleDir={onToggleDir}
              onSelectEntry={onSelectEntry}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function DirectoryTree({
  owner,
  repo,
  branch = 'main',
  entries = [],
  truncated = false,
  totalEntries = 0,
}) {
  const [filterText, setFilterText] = useState('');
  const [selectedNode, setSelectedNode] = useState(null);
  const [expandedPaths, setExpandedPaths] = useState(() => {
    const initial = new Set();
    for (const item of entries) {
      if (item.type === 'dir' && !item.path.includes('/')) {
        initial.add(item.path);
      }
    }
    return initial;
  });

  const [filePreview, setFilePreview] = useState(null);
  const [loadingFile, setLoadingFile] = useState(false);
  const [fileError, setFileError] = useState(null);

  const filteredEntries = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((item) => item.path.toLowerCase().includes(q));
  }, [entries, filterText]);

  const treeNodes = useMemo(
    () => buildDirectoryTree(filteredEntries),
    [filteredEntries]
  );

  // When searching, auto-expand matching parent folders
  const effectiveExpanded = useMemo(() => {
    if (!filterText.trim()) return expandedPaths;
    const allDirs = new Set();
    for (const item of filteredEntries) {
      const parts = item.path.split('/');
      let cur = '';
      for (let i = 0; i < parts.length - 1; i += 1) {
        cur = cur ? `${cur}/${parts[i]}` : parts[i];
        allDirs.add(cur);
      }
    }
    return allDirs;
  }, [filterText, filteredEntries, expandedPaths]);

  const keyFiles = useMemo(() => {
    return entries
      .filter((e) => getEntryExplanation(e.path, e.type).important && !e.path.includes('/'))
      .slice(0, 8);
  }, [entries]);

  const toggleDir = (dirPath) => {
    setExpandedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(dirPath)) next.delete(dirPath);
      else next.add(dirPath);
      return next;
    });
  };

  const expandAll = () => {
    const dirs = new Set();
    for (const item of entries) {
      if (item.type === 'dir') dirs.add(item.path);
    }
    setExpandedPaths(dirs);
  };

  const collapseAll = () => {
    setExpandedPaths(new Set());
  };

  const handleSelectEntry = (node) => {
    setSelectedNode(node);
    setFilePreview(null);
    setFileError(null);
  };

  const handlePreviewFile = async (targetPath) => {
    setLoadingFile(true);
    setFileError(null);
    setFilePreview(null);
    try {
      const data = await fetchRepositoryFile(owner, repo, targetPath, branch);
      setFilePreview(data);
    } catch (err) {
      setFileError(err.message);
    } finally {
      setLoadingFile(false);
    }
  };

  const selectedInfo = selectedNode
    ? getEntryExplanation(selectedNode.path, selectedNode.type)
    : null;

  const githubUrl = selectedNode
    ? `https://github.com/${owner}/${repo}/${selectedNode.type === 'dir' ? 'tree' : 'blob'}/${encodeURIComponent(branch)}/${selectedNode.path}`
    : `https://github.com/${owner}/${repo}`;

  if (!entries || entries.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[#30363d] bg-[#0d1117] p-8 text-center text-sm text-[#8b949e]">
        <FolderTree className="mx-auto h-8 w-8 text-[#6e7681] mb-2" />
        No directory entries were returned for this repository branch.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Important Root Files Quick Pills */}
      {keyFiles.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 text-[#8b949e]">
            <Sparkles className="h-3.5 w-3.5 text-[#3fb950]" />
            Start with:
          </span>
          {keyFiles.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() =>
                handleSelectEntry({
                  name: item.path,
                  path: item.path,
                  type: item.type,
                  size: item.size,
                })
              }
              className={`rounded-full border px-2.5 py-0.5 font-mono transition-colors ${
                selectedNode?.path === item.path
                  ? 'border-[#388bfd] bg-[#1f6feb]/20 text-[#e6edf3]'
                  : 'border-[#30363d] bg-[#0d1117] text-[#c9d1d9] hover:border-[#58a6ff]'
              }`}
            >
              {item.path}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Interactive Tree */}
        <div className="lg:col-span-6 rounded-lg border border-[#30363d] bg-[#0d1117] overflow-hidden flex flex-col">
          <div className="border-b border-[#21262d] bg-[#161b22] p-2.5 flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[160px]">
              <Search className="h-3.5 w-3.5 text-[#6e7681] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter files and folders..."
                aria-label="Filter repository files"
                className="w-full rounded-md border border-[#30363d] bg-[#0d1117] pl-8 pr-2.5 py-1 text-xs text-[#e6edf3] placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1 text-[11px]">
              <button
                type="button"
                onClick={expandAll}
                className="rounded border border-[#30363d] bg-[#0d1117] px-2 py-1 text-[#8b949e] hover:text-[#e6edf3]"
              >
                Expand
              </button>
              <button
                type="button"
                onClick={collapseAll}
                className="rounded border border-[#30363d] bg-[#0d1117] px-2 py-1 text-[#8b949e] hover:text-[#e6edf3]"
              >
                Collapse
              </button>
            </div>
          </div>

          <div className="max-h-[460px] overflow-y-auto py-1.5">
            {treeNodes.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-[#8b949e]">
                No files matched &ldquo;{filterText}&rdquo;.
              </p>
            ) : (
              treeNodes.map((node) => (
                <TreeNode
                  key={node.path}
                  node={node}
                  depth={0}
                  expandedPaths={effectiveExpanded}
                  selectedPath={selectedNode?.path}
                  onToggleDir={toggleDir}
                  onSelectEntry={handleSelectEntry}
                />
              ))
            )}
          </div>

          <div className="border-t border-[#21262d] bg-[#161b22] px-3 py-2 text-[11px] text-[#8b949e] flex flex-wrap items-center justify-between gap-2">
            <span>
              Branch: <code className="font-mono text-[#e6edf3]">{branch}</code> ·{' '}
              {entries.length} shown{totalEntries > entries.length ? ` of ${totalEntries}` : ''}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#3fb950]" />
              Important file/folder
            </span>
          </div>

          {truncated && (
            <div className="border-t border-[#d29922]/30 bg-[#d29922]/10 px-3 py-1.5 text-[11px] text-[#e3b341]">
              Showing the top-level and shallowest {entries.length} entries for fast browsing. View the complete tree on GitHub.
            </div>
          )}
        </div>

        {/* Right: Beginner Explanation & Optional Live File Preview */}
        <div className="lg:col-span-6 rounded-lg border border-[#30363d] bg-[#161b22] p-4 flex flex-col gap-4">
          {!selectedNode ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4 text-[#8b949e]">
              <FolderTree className="h-9 w-9 text-[#58a6ff] mb-3 opacity-80" />
              <h4 className="text-sm font-semibold text-[#e6edf3]">
                Explore the Repository Structure
              </h4>
              <p className="mt-1.5 text-xs max-w-sm leading-relaxed">
                Click any file or folder in the directory tree to get a beginner-friendly explanation of its purpose and preview text files live from GitHub.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium mb-1.5 ${
                        selectedInfo.important
                          ? 'border-[#2ea043]/40 bg-[#238636]/15 text-[#3fb950]'
                          : 'border-[#30363d] bg-[#0d1117] text-[#8b949e]'
                      }`}
                    >
                      {selectedInfo.category}
                    </span>
                    <h4 className="font-mono text-sm font-semibold text-[#e6edf3] break-all">
                      {selectedNode.path}
                    </h4>
                  </div>
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 inline-flex items-center gap-1 rounded-md border border-[#30363d] bg-[#21262d] px-2.5 py-1.5 text-xs text-[#e6edf3] hover:bg-[#30363d]"
                  >
                    GitHub
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <p className="text-sm text-[#c9d1d9] leading-relaxed rounded-md border border-[#21262d] bg-[#0d1117] p-3">
                  {selectedInfo.description}
                </p>

                {selectedNode.type === 'file' && (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-[#8b949e] font-mono">
                      {selectedNode.size !== null ? formatFileSize(selectedNode.size) : 'File'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handlePreviewFile(selectedNode.path)}
                      disabled={loadingFile}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#238636] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2ea043] disabled:opacity-50"
                    >
                      {loadingFile ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                      Preview File
                    </button>
                  </div>
                )}
              </div>

              {fileError && (
                <div className="flex items-start gap-2 rounded-md border border-[#f85149]/30 bg-[#f85149]/10 p-3 text-xs text-[#f85149]">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{fileError}</span>
                </div>
              )}

              {filePreview && (
                <div className="rounded-md border border-[#30363d] bg-[#010409] overflow-hidden">
                  <div className="border-b border-[#21262d] bg-[#0d1117] px-3 py-1.5 text-[11px] text-[#8b949e] flex items-center justify-between">
                    <span className="font-mono truncate">{filePreview.path}</span>
                    {filePreview.truncated && (
                      <span className="text-[#d29922]">Truncated preview</span>
                    )}
                  </div>
                  {filePreview.binary ? (
                    <p className="p-4 text-xs text-[#8b949e]">
                      Binary file cannot be previewed as text. Open it on GitHub to view or download.
                    </p>
                  ) : filePreview.tooLarge ? (
                    <p className="p-4 text-xs text-[#8b949e]">
                      This file is larger than 64 KB ({formatFileSize(filePreview.size)}). View it directly on GitHub.
                    </p>
                  ) : (
                    <pre className="max-h-72 overflow-auto p-3 font-mono text-[11px] leading-relaxed text-[#e6edf3]">
                      {filePreview.content || '(Empty file)'}
                    </pre>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
