import { Database, Moon, Plus, Sun, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { navigateToProject } from '../App';
import { useProjectsStore } from '../store/useProjectsStore';
import { useThemeStore } from '../store/useThemeStore';

function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

export default function Dashboard() {
  const projects = useProjectsStore((s) => s.projects);
  const createNew = useProjectsStore((s) => s.createNew);
  const remove = useProjectsStore((s) => s.remove);
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [name, setName] = useState('');
  const [seedSample, setSeedSample] = useState(true);

  async function handleCreate() {
    const project = await createNew(name.trim() || 'Untitled Project', 'postgresql', seedSample);
    setShowNewDialog(false);
    setName('');
    navigateToProject(project.id);
  }

  return (
    <div className="min-h-screen bg-canvas dark:bg-gray-950">
      <header className="border-b border-black/5 bg-panel px-4 py-4 dark:border-white/10 dark:bg-gray-900 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={`${import.meta.env.BASE_URL}Hyphen.png`} alt="Hyphen DB Studio" className="w-20 sm:w-24" />
            <span className="text-lg font-semibold dark:text-gray-100"> DB Studio</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-gray-500 dark:text-gray-400 sm:inline">Internal database diagramming</span>
            <button
              onClick={toggleTheme}
              className="rounded p-1.5 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
              title="Toggle dark mode"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-xl font-semibold dark:text-gray-100">Projects</h1>
          <button
            onClick={() => setShowNewDialog(true)}
            className="flex items-center gap-1.5 rounded-md bg-sky-600 px-3 py-2 text-sm font-medium text-white hover:bg-sky-700"
          >
            <Plus className="h-4 w-4" /> New Project
          </button>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 bg-panel p-12 text-center text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400">
            No projects yet. Create one to start modeling a schema.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <div
                key={project.id}
                onClick={() => navigateToProject(project.id)}
                className="group relative cursor-pointer rounded-lg border border-black/5 bg-panel p-4 shadow-sm transition hover:shadow-md dark:border-white/10 dark:bg-gray-900"
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Delete project "${project.name}"? This cannot be undone.`)) remove(project.id);
                  }}
                  className="absolute right-3 top-3 hidden rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600 group-hover:block dark:text-gray-500 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                  title="Delete project"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <div className="mb-2 text-base font-semibold dark:text-gray-100">{project.name}</div>
                <div className="mb-3 text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">{project.databaseType}</div>
                <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                  <span>{project.schema.tables.length} tables</span>
                  <span>Modified {relativeTime(project.updatedAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {showNewDialog && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/30 p-4" onClick={() => setShowNewDialog(false)}>
          <div className="w-[min(90vw,24rem)] rounded-lg bg-panel p-5 shadow-xl dark:bg-gray-900" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-4 text-lg font-semibold dark:text-gray-100">New Project</h2>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              placeholder="e.g. Zed Properties"
              className="mb-4 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
            <label className="mb-4 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
              <input type="checkbox" checked={seedSample} onChange={(e) => setSeedSample(e.target.checked)} />
              Start from example schema
            </label>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowNewDialog(false)}
                className="rounded-md px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Cancel
              </button>
              <button onClick={handleCreate} className="rounded-md bg-sky-600 px-3 py-2 text-sm font-medium text-white hover:bg-sky-700">
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
