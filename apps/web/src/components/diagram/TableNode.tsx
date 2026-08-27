import { Handle, Position, type NodeProps } from '@xyflow/react';
import { ChevronDown, ChevronUp, Key, Link2 } from 'lucide-react';
import { memo, useState, type CSSProperties } from 'react';
import type { Column } from '@hyphen-db-studio/schema-core';
import { useDiagramViewStore } from '../../store/useDiagramViewStore';
import { useThemeStore } from '../../store/useThemeStore';

const COLLAPSE_THRESHOLD = 6;

export interface TableNodeData {
  name: string;
  columns: Column[];
  color?: string;
  groupColor?: string;
  isSelected: boolean;
  fkColumnIds: Set<string>;
  [key: string]: unknown;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const value = parseInt(clean.length === 3 ? clean.replace(/./g, (c) => c + c) : clean, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** Opaque blend of `hex` into a base color, at `amount` (0-1). The table sits visually
 * above its group's own translucent wash — blending onto an opaque base (rather than
 * stacking another semi-transparent tint on top) is what keeps the result matching the
 * group's hue instead of compounding into something more saturated than either alone. */
function mix(hex: string, base: [number, number, number], amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const [br, bg, bb] = base;
  const blend = (c: number, bc: number) => Math.round(bc + (c - bc) * amount);
  return `rgb(${blend(r, br)}, ${blend(g, bg)}, ${blend(b, bb)})`;
}

const WHITE: [number, number, number] = [255, 255, 255];
const DARK_BODY_BASE: [number, number, number] = [31, 41, 55]; // tailwind gray-800
const DARK_HEADER_BASE: [number, number, number] = [17, 24, 39]; // tailwind gray-900

function TableNode({ data }: NodeProps & { data: TableNodeData }) {
  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === 'dark';
  const [expanded, setExpanded] = useState(false);
  const forceExpandColumns = useDiagramViewStore((s) => s.forceExpandColumns);
  const canCollapse = data.columns.length > COLLAPSE_THRESHOLD;
  const showAll = expanded || forceExpandColumns;
  const visibleColumns = canCollapse && !showAll ? data.columns.slice(0, COLLAPSE_THRESHOLD) : data.columns;
  const hiddenCount = data.columns.length - visibleColumns.length;
  // A table that belongs to a colored group inherits a wash of that same color, so it
  // visually reads as part of that domain — the row text itself stays a fixed neutral
  // color regardless, so legibility never depends on how light/dark the tint is.
  const tint = data.color ?? data.groupColor;

  const cardStyle: CSSProperties = {};
  const headerStyle: CSSProperties = {};
  if (tint) {
    cardStyle.backgroundColor = mix(tint, isDark ? DARK_BODY_BASE : WHITE, isDark ? 0.22 : 0.12);
    headerStyle.backgroundColor = mix(tint, isDark ? DARK_HEADER_BASE : WHITE, isDark ? 0.34 : 0.22);
    const borderAlpha = isDark ? '80' : '55';
    headerStyle.borderColor = `${tint}${borderAlpha}`;
    if (!data.isSelected) cardStyle.borderColor = `${tint}${borderAlpha}`;
  }

  return (
    <div
      className={`w-[240px] overflow-hidden rounded-md border-2 bg-white shadow-sm dark:bg-gray-800 ${
        data.isSelected
          ? 'border-sky-600 ring-[3px] ring-sky-300 shadow-[0_4px_16px_rgba(79,70,229,0.35)] dark:border-sky-400 dark:ring-sky-500/50 dark:shadow-[0_4px_16px_rgba(129,140,248,0.35)]'
          : tint
            ? ''
            : 'border-gray-300 dark:border-gray-600'
      }`}
      style={cardStyle}
    >
      <div
        className="border-b border-gray-200 bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
        style={headerStyle}
      >
        {data.name}
      </div>
      <div>
        {visibleColumns.map((col) => (
          <div
            key={col.id}
            className="relative flex items-center gap-1.5 border-b border-gray-100 px-3 py-1.5 text-xs last:border-b-0 dark:border-gray-700"
          >
            <Handle type="target" position={Position.Left} id={col.id} className="!h-2 !w-2 !border-0 !bg-sky-400" />
            {col.settings.pk ? (
              <Key className="h-3 w-3 shrink-0 text-amber-500" />
            ) : data.fkColumnIds.has(col.id) ? (
              <Link2 className="h-3 w-3 shrink-0 text-sky-500" />
            ) : (
              <span className="w-3 shrink-0" />
            )}
            <span className="flex-1 truncate font-medium text-gray-800 dark:text-gray-100">{col.name}</span>
            <span className="shrink-0 text-gray-400 dark:text-gray-500">{col.type}</span>
            <Handle type="source" position={Position.Right} id={col.id} className="!h-2 !w-2 !border-0 !bg-sky-400" />
          </div>
        ))}
        {canCollapse && !forceExpandColumns && (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex w-full items-center justify-center gap-1 border-t border-gray-100 bg-gray-50/50 py-1 text-[11px] font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3 w-3" /> Show less
              </>
            ) : (
              <>
                <ChevronDown className="h-3 w-3" /> See {hiddenCount} more
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

export default memo(TableNode);
