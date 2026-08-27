import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export interface ContextMenuItem {
  label: string;
  onSelect: () => void;
  danger?: boolean;
}

export interface ContextMenuState {
  x: number;
  y: number;
  items: ContextMenuItem[];
}

export default function ContextMenu({ state, onClose }: { state: ContextMenuState | null; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!state) return;
    function handlePointerDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    // Capture phase: React Flow's own controls (zoom, pan, node drag handles) call
    // stopPropagation on their pointer events, which would otherwise stop a bubble-phase
    // listener on window from ever seeing the click.
    window.addEventListener('mousedown', handlePointerDown, true);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', onClose, true);
    window.addEventListener('resize', onClose);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown, true);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', onClose, true);
      window.removeEventListener('resize', onClose);
    };
  }, [state, onClose]);

  if (!state) return null;

  const menuWidth = 180;
  const menuHeight = state.items.length * 32 + 8;
  const x = Math.min(state.x, window.innerWidth - menuWidth - 8);
  const y = Math.min(state.y, window.innerHeight - menuHeight - 8);

  return createPortal(
    <div
      ref={ref}
      style={{ position: 'fixed', left: x, top: y, width: menuWidth }}
      className="z-50 overflow-hidden rounded-md border border-black/10 bg-panel py-1 text-sm shadow-xl dark:border-white/10 dark:bg-gray-800"
    >
      {state.items.map((item, i) => (
        <button
          key={i}
          onClick={() => {
            item.onSelect();
            onClose();
          }}
          className={`block w-full px-3 py-1.5 text-left hover:bg-gray-50 dark:hover:bg-gray-700 ${
            item.danger ? 'text-red-600 dark:text-red-400' : 'text-gray-800 dark:text-gray-200'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>,
    document.body,
  );
}
