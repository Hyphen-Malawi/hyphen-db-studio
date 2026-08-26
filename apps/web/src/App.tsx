import { useEffect, useState } from 'react';
import Dashboard from './pages/Dashboard';
import Editor from './pages/Editor';
import { useProjectsStore } from './store/useProjectsStore';

function parseRoute(hash: string): { page: 'dashboard' } | { page: 'editor'; projectId: string } {
  const match = hash.match(/^#\/project\/(.+)$/);
  if (match) return { page: 'editor', projectId: match[1] };
  return { page: 'dashboard' };
}

export default function App() {
  const hydrate = useProjectsStore((s) => s.hydrate);
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));

  useEffect(() => {
    hydrate();
    const onHashChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [hydrate]);

  if (route.page === 'editor') {
    return <Editor projectId={route.projectId} />;
  }
  return <Dashboard />;
}

export function navigateToProject(id: string) {
  window.location.hash = `#/project/${id}`;
}

export function navigateToDashboard() {
  window.location.hash = '#/';
}
