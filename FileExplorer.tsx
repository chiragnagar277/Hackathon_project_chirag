'use client';
import { useState } from 'react';
import { FileCode, Folder, ChevronRight, ChevronDown } from 'lucide-react';

export function FileExplorer({ files, projectId }: any) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set(['root']));
  const [selected, setSelected] = useState<any>(null);

  const buildTree = (files: any[]) => {
    const tree: any = { name: 'project', path: '', children: {} };
    for (const file of files) {
      const parts = file.path.split('/');
      let current = tree;
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (i === parts.length - 1) current.children[part] = { ...file, isFile: true };
        else {
          if (!current.children[part]) current.children[part] = { name: part, path: parts.slice(0, i + 1).join('/'), children: {} };
          current = current.children[part];
        }
      }
    }
    return tree;
  };

  const tree = buildTree(files);

  const renderNode = (node: any, depth = 0) => {
    if (node.isFile) return (
      <div key={node.id} onClick={() => setSelected(node)}
        className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer hover:bg-gray-800 ${selected?.id === node.id ? 'bg-indigo-900/30 text-indigo-400' : ''}`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}>
        <FileCode className="w-4 h-4 text-gray-500" /><span className="text-sm">{node.name}</span><span className="text-xs text-gray-600 ml-auto">{node.size}b</span>
      </div>
    );
    const isExpanded = expanded.has(node.path);
    return (
      <div key={node.path || node.name}>
        <div onClick={() => { const n = new Set(expanded); n.has(node.path) ? n.delete(node.path) : n.add(node.path); setExpanded(n); }}
          className="flex items-center gap-2 px-2 py-1 rounded cursor-pointer hover:bg-gray-800" style={{ paddingLeft: `${depth * 16 + 8}px` }}>
          {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          <Folder className="w-4 h-4 text-amber-500" /><span className="text-sm font-medium">{node.name}</span>
        </div>
        {isExpanded && <div>{Object.values(node.children).map((child: any) => renderNode(child, depth + 1))}</div>}
      </div>
    );
  };

  return (
    <div className="card">
      <h3 className="font-semibold mb-3">Project Files</h3>
      <div className="grid grid-cols-2 gap-4">
        <div className="border border-gray-800 rounded-lg p-2 max-h-64 overflow-auto">{renderNode(tree)}</div>
        <div className="border border-gray-800 rounded-lg p-3">
          {selected ? (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-sm">{selected.path}</span><span className="text-xs text-gray-500">{selected.extension}</span>
              </div>
              <pre className="text-xs text-gray-400 overflow-auto max-h-48 bg-gray-950 p-2 rounded">{selected.content?.substring(0, 2000) || 'No content'}</pre>
            </div>
          ) : <p className="text-sm text-gray-500 text-center py-8">Select a file to view</p>}
        </div>
      </div>
    </div>
  );
}