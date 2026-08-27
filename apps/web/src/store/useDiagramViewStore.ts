import type { ReactFlowInstance } from '@xyflow/react';
import { create } from 'zustand';

export type InteractionMode = 'select' | 'pan';

interface DiagramViewState {
  instance: ReactFlowInstance | null;
  setInstance: (instance: ReactFlowInstance | null) => void;
  interactionMode: InteractionMode;
  setInteractionMode: (mode: InteractionMode) => void;
  toast: string | null;
  showToast: (message: string) => void;
  /** While true, the canvas renders every node/edge regardless of viewport culling.
   * Needed so a full-diagram export can capture nodes that are currently scrolled out
   * of view — onlyRenderVisibleElements unmounts those from the DOM entirely, so no
   * amount of transform math on the export clone can make them appear otherwise. */
  forceRenderAll: boolean;
  setForceRenderAll: (value: boolean) => void;
  /** While true, every TableNode ignores its local "See more" collapse state and renders
   * all of its columns — set during PNG/SVG export so the exported image isn't missing
   * whatever columns happened to be collapsed on screen. */
  forceExpandColumns: boolean;
  setForceExpandColumns: (value: boolean) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

/** Ephemeral (non-persisted) handle to the live React Flow instance, so keyboard shortcuts
 * defined outside the canvas (fit view, etc.) can drive it without prop-drilling. */
export const useDiagramViewStore = create<DiagramViewState>((set) => ({
  instance: null,
  setInstance: (instance) => set({ instance }),
  interactionMode: 'select',
  setInteractionMode: (mode) => set({ interactionMode: mode }),
  toast: null,
  showToast: (message) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toast: message });
    toastTimer = setTimeout(() => set({ toast: null }), 2200);
  },
  forceRenderAll: false,
  setForceRenderAll: (value) => set({ forceRenderAll: value }),
  forceExpandColumns: false,
  setForceExpandColumns: (value) => set({ forceExpandColumns: value }),
}));
