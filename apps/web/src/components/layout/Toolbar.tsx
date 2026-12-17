import {
  ArrowLeft,
  Command,
  Download,
  LayoutGrid,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Redo2,
  Sun,
  Undo2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { generateDbml } from '@hyphen-db-studio/dbml-generator';
import { generateSql } from '@hyphen-db-studio/sql-generator';
import { navigateToDashboard } from '../../App';
import type { Peer } from '../../lib/collabSocket';
import { downloadTextFile, exportDiagramAsPdf, exportDiagramAsPng, exportDiagramAsSvg } from '../../lib/export';
import { importSchemaFromText, readFileAsText } from '../../lib/importSchema';
import { useDiagramViewStore } from '../../store/useDiagramViewStore';
import { useSchemaStore } from '../../store/useSchemaStore';
import { useThemeStore } from '../../store/useThemeStore';

interface ToolbarProps {
  diagramRef: React.RefObject<HTMLDivElement>;
  onOpenCommandPalette: () => void;
  leftOpen: boolean;
  onToggleLeft: () => void;
  rightOpen: boolean;
  onToggleRight: () => void;
  peers: Peer[];
}

export default function Toolbar({ diagramRef, onOpenCommandPalette, leftOpen, onToggleLeft, rightOpen, onToggleRight, peers }: ToolbarProps) {
  const projectName = useSchemaStore((s) => s.projectName);
  const dirty = useSchemaStore((s) => s.dirty);
  const rename = useSchemaStore((s) => s.rename);
  const save = useSchemaStore((s) => s.save);
  const undo = useSchemaStore((s) => s.undo);
  const redo = useSchemaStore((s) => s.redo);
  const canUndo = useSchemaStore((s) => s.past.length > 0);
  const canRedo = useSchemaStore((s) => s.future.length > 0);
  const autoLayout = useSchemaStore((s) => s.autoLayout);
  const schema = useSchemaStore((s) => s.schema);
  const dbmlSource = useSchemaStore((s) => s.dbmlSource);
  const commitSchema = useSchemaStore((s) => s.commitSchema);
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const reactFlowInstance = useDiagramViewStore((s) => s.instance);

  const [exportMenuPos, setExportMenuPos] = useState<{ x: number; y: number } | null>(null);
  const exportButtonRef = useRef<HTMLButtonElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!exportMenuPos) return;
    function close() {
      setExportMenuPos(null);
    }
    function handlePointerDown(e: MouseEvent) {
      if (exportButtonRef.current?.contains(e.target as Node)) return;
      if (exportMenuRef.current?.contains(e.target as Node)) return;
      close();
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') close();
    }
    // Capture phase so this still fires even if something the click lands on (e.g. a
    // React Flow control) calls stopPropagation on the way up.
    window.addEventListener('mousedown', handlePointerDown, true);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown, true);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [exportMenuPos]);

  function toggleExportMenu() {
    if (exportMenuPos) {
      setExportMenuPos(null);
      return;
    }
    const rect = exportButtonRef.current?.getBoundingClientRect();
    if (!rect) return;
    setExportMenuPos({ x: rect.left, y: rect.bottom + 4 });
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await readFileAsText(file);
    const result = importSchemaFromText(text);
    commitSchema(result.schema, { regenerateDbml: false });
    useSchemaStore.setState({ dbmlSource: result.dbmlSource, parseErrors: result.errors as any });
    e.target.value = '';
  }

  const iconButtonClass = 'rounded p-1.5 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800';

  return (
    <div className="flex h-12 items-center gap-2 overflow-x-auto border-b border-black/5 bg-panel px-3 dark:border-white/10 dark:bg-gray-900">
      <button onClick={navigateToDashboard} className={`shrink-0 ${iconButtonClass}`} title="Back to dashboard">
        <ArrowLeft className="h-4 w-4" />
      </button>
      <button onClick={onToggleLeft} className={`shrink-0 ${iconButtonClass}`} title="Toggle schema explorer">
        {leftOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
      </button>

      <input
        value={projectName}
        onChange={(e) => rename(e.target.value)}
        onBlur={save}
        className="max-w-[35vw] truncate rounded bg-transparent px-2 py-1 text-sm font-medium hover:bg-gray-50 focus:bg-gray-50 focus:outline-none dark:text-gray-100 dark:hover:bg-gray-800 dark:focus:bg-gray-800 sm:max-w-none"
        style={{ width: `${Math.max(projectName.length + 2, 10)}ch` }}
      />
      <span className="hidden shrink-0 text-xs text-gray-400 dark:text-gray-500 sm:inline">{dirty ? 'Unsaved' : 'Saved'}</span>

      <div className="mx-2 h-5 w-px shrink-0 bg-gray-200 dark:bg-gray-700" />

      <button disabled={!canUndo} onClick={undo} className={`shrink-0 ${iconButtonClass} disabled:opacity-30`} title="Undo (Ctrl+Z)">
        <Undo2 className="h-4 w-4" />
      </button>
      <button disabled={!canRedo} onClick={redo} className={`shrink-0 ${iconButtonClass} disabled:opacity-30`} title="Redo (Ctrl+Shift+Z)">
        <Redo2 className="h-4 w-4" />
      </button>

      <div className="mx-2 h-5 w-px shrink-0 bg-gray-200 dark:bg-gray-700" />

      <button
        onClick={autoLayout}
        className="flex shrink-0 items-center gap-1 rounded px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
        title="Auto Layout (F)"
      >
        <LayoutGrid className="h-4 w-4" /> <span className="hidden sm:inline">Auto Layout</span>
      </button>

      <button
        onClick={() => fileInputRef.current?.click()}
        className="flex shrink-0 items-center gap-1 rounded px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
        title="Import"
      >
        <Upload className="h-4 w-4" /> <span className="hidden sm:inline">Import</span>
      </button>
      <input ref={fileInputRef} type="file" accept=".dbml,.sql,.txt" className="hidden" onChange={handleImportFile} />

      <div className="relative shrink-0">
        <button
          ref={exportButtonRef}
          onClick={toggleExportMenu}
          className="flex items-center gap-1 rounded px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
          title="Export"
        >
          <Download className="h-4 w-4" /> <span className="hidden sm:inline">Export</span>
        </button>
        {exportMenuPos &&
          createPortal(
            <div
              ref={exportMenuRef}
              style={{ position: 'fixed', left: exportMenuPos.x, top: exportMenuPos.y }}
              className="z-50 w-44 rounded-md border border-black/5 bg-panel py-1 shadow-lg dark:border-white/10 dark:bg-gray-800"
            >
              <button
                className="block w-full px-3 py-1.5 text-left text-sm hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700"
                onClick={() => {
                  downloadTextFile(`${projectName}.dbml`, dbmlSource || generateDbml(schema));
                  setExportMenuPos(null);
                }}
              >
                DBML source
              </button>
              <button
                className="block w-full px-3 py-1.5 text-left text-sm hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700"
                onClick={() => {
                  downloadTextFile(`${projectName}.sql`, generateSql(schema));
                  setExportMenuPos(null);
                }}
              >
                SQL (PostgreSQL)
              </button>
              <button
                className="block w-full px-3 py-1.5 text-left text-sm hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700"
                onClick={async () => {
                  if (diagramRef.current && reactFlowInstance) {
                    await exportDiagramAsPng(
                      diagramRef.current,
                      reactFlowInstance,
                      `${projectName}.png`,
                      theme === 'dark' ? '#030712' : '#eef0f4',
                    );
                  }
                  setExportMenuPos(null);
                }}
              >
                Diagram as PNG
              </button>
              <button
                className="block w-full px-3 py-1.5 text-left text-sm hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700"
                onClick={async () => {
                  if (diagramRef.current && reactFlowInstance) {
                    await exportDiagramAsSvg(
                      diagramRef.current,
                      reactFlowInstance,
                      `${projectName}.svg`,
                      theme === 'dark' ? '#030712' : '#eef0f4',
                    );
                  }
                  setExportMenuPos(null);
                }}
              >
                Diagram as SVG
              </button>
              <button
                className="block w-full px-3 py-1.5 text-left text-sm hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700"
                onClick={async () => {
                  if (diagramRef.current && reactFlowInstance) {
                    await exportDiagramAsPdf(
                      diagramRef.current,
                      reactFlowInstance,
                      `${projectName}.pdf`,
                      theme === 'dark' ? '#030712' : '#eef0f4',
                    );
                  }
                  setExportMenuPos(null);
                }}
              >
                Diagram as PDF
              </button>
            </div>,
            document.body,
          )}
      </div>

      <div className="flex-1" />

      {peers.length > 0 && (
        <div className="flex shrink-0 items-center -space-x-1.5" title={peers.map((p) => p.name).join(', ')}>
          {peers.slice(0, 5).map((peer) => (
            <div
              key={peer.clientId}
              className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-panel text-[10px] font-semibold text-white dark:border-gray-900"
              style={{ backgroundColor: peer.color }}
            >
              {peer.name.charAt(0)}
            </div>
          ))}
          {peers.length > 5 && (
            <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-panel bg-gray-400 text-[10px] font-semibold text-white dark:border-gray-900">
              +{peers.length - 5}
            </div>
          )}
        </div>
      )}

      <button onClick={toggleTheme} className={`shrink-0 ${iconButtonClass}`} title="Toggle dark mode">
        {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <button
        onClick={onOpenCommandPalette}
        className="hidden shrink-0 items-center gap-1.5 rounded border border-gray-200 px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 sm:flex"
      >
        <Command className="h-3.5 w-3.5" /> K
      </button>

      <button onClick={onToggleRight} className={`shrink-0 ${iconButtonClass}`} title="Toggle properties panel">
        {rightOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
      </button>
    </div>
  );
}
