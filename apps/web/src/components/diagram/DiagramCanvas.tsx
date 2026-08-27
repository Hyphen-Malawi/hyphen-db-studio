import {
  applyNodeChanges,
  Background,
  Controls,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeChange,
  type OnNodeDrag,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Hand, MousePointer2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { estimateTableHeight } from '@hyphen-db-studio/diagram-engine';
import type { RefType } from '@hyphen-db-studio/schema-core';
import { useDiagramViewStore } from '../../store/useDiagramViewStore';
import { useSchemaStore } from '../../store/useSchemaStore';
import { useThemeStore } from '../../store/useThemeStore';
import ContextMenu, { type ContextMenuState } from './ContextMenu';
import GroupNode from './GroupNode';
import RelationshipEdge from './RelationshipEdge';
import TableNode from './TableNode';

const NODE_WIDTH = 240;
const GROUP_PREFIX = 'group:';
// Note: the React Flow node "type" is intentionally NOT "group" — that string collides
// with a reserved class (.react-flow__node-group) that ships a default 1px dark border
// and selection box-shadow in @xyflow/react's base stylesheet, which showed through as an
// unwanted solid outline no matter what we styled in our own component.
const nodeTypes = { table: TableNode, domainGroup: GroupNode };
const edgeTypes = { relationship: RelationshipEdge };

function computeForeignKeyColumnIds(relationships: ReturnType<typeof useSchemaStore.getState>['schema']['relationships']): Set<string> {
  const fk = new Set<string>();
  for (const rel of relationships) {
    if (rel.type === '<') fk.add(rel.toColumnId);
    else fk.add(rel.fromColumnId);
  }
  return fk;
}

function InteractionModeToggle() {
  const interactionMode = useDiagramViewStore((s) => s.interactionMode);
  const setInteractionMode = useDiagramViewStore((s) => s.setInteractionMode);

  return (
    <Panel position="top-left">
      <div className="flex items-center gap-0.5 rounded-lg border border-black/10 bg-panel p-1 shadow-md dark:border-white/10 dark:bg-gray-800">
        <button
          onClick={() => setInteractionMode('select')}
          title="Select mode: drag an element to move it, drag empty canvas to pan"
          className={`rounded-md p-1.5 ${
            interactionMode === 'select' ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300' : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
          }`}
        >
          <MousePointer2 className="h-4 w-4" />
        </button>
        <button
          onClick={() => setInteractionMode('pan')}
          title="Pan mode: drag anywhere to move the canvas"
          className={`rounded-md p-1.5 ${
            interactionMode === 'pan' ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300' : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
          }`}
        >
          <Hand className="h-4 w-4" />
        </button>
      </div>
    </Panel>
  );
}

function ToastPanel() {
  const toast = useDiagramViewStore((s) => s.toast);
  if (!toast) return null;
  return (
    <Panel position="top-center">
      <div className="rounded-md bg-gray-900/90 px-3 py-1.5 text-xs font-medium text-white shadow-lg dark:bg-gray-100/90 dark:text-gray-900">
        {toast}
      </div>
    </Panel>
  );
}

function FlowInner({ containerRef }: { containerRef: React.RefObject<HTMLDivElement> }) {
  const tables = useSchemaStore((s) => s.schema.tables);
  const groups = useSchemaStore((s) => s.schema.groups);
  const relationships = useSchemaStore((s) => s.schema.relationships);
  const selection = useSchemaStore((s) => s.selection);
  const setSelection = useSchemaStore((s) => s.setSelection);
  const setTablePosition = useSchemaStore((s) => s.setTablePosition);
  const setTablePositions = useSchemaStore((s) => s.setTablePositions);
  const addRelationship = useSchemaStore((s) => s.addRelationship);
  const autoLayout = useSchemaStore((s) => s.autoLayout);
  const addTable = useSchemaStore((s) => s.addTable);
  const duplicateTable = useSchemaStore((s) => s.duplicateTable);
  const deleteTable = useSchemaStore((s) => s.deleteTable);
  const addGroup = useSchemaStore((s) => s.addGroup);
  const deleteGroup = useSchemaStore((s) => s.deleteGroup);
  const deleteRelationship = useSchemaStore((s) => s.deleteRelationship);
  const reactFlow = useReactFlow();
  const setInstance = useDiagramViewStore((s) => s.setInstance);
  const interactionMode = useDiagramViewStore((s) => s.interactionMode);
  const showToast = useDiagramViewStore((s) => s.showToast);
  const forceRenderAll = useDiagramViewStore((s) => s.forceRenderAll);
  const theme = useThemeStore((s) => s.theme);
  const didAutoLayout = useRef(false);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    if (didAutoLayout.current) return;
    if (tables.length > 0 && tables.some((t) => !t.position)) {
      didAutoLayout.current = true;
      autoLayout();
    }
  }, [tables, autoLayout]);

  const fkColumnIds = useMemo(() => computeForeignKeyColumnIds(relationships), [relationships]);
  const selectedTableId = selection?.type === 'table' ? selection.id : null;
  const selectedGroupId = selection?.type === 'group' ? selection.id : null;

  // Highlight every relationship touching the selected table, or — when a group is
  // selected instead — every relationship touching any of that group's member tables
  // (both the ones crossing out to other groups and the ones between two of its own
  // members), so selecting a domain lights up all of its connectors at once.
  const connectedEdgeIds = useMemo(() => {
    let memberIds: Set<string> | null = null;
    if (selectedTableId) {
      memberIds = new Set([selectedTableId]);
    } else if (selectedGroupId) {
      memberIds = new Set(tables.filter((t) => t.groupId === selectedGroupId).map((t) => t.id));
    }
    if (!memberIds || memberIds.size === 0) return null;
    const ids = new Set<string>();
    for (const rel of relationships) {
      if (memberIds.has(rel.fromTableId) || memberIds.has(rel.toTableId)) ids.add(rel.id);
    }
    return ids;
  }, [relationships, selectedTableId, selectedGroupId, tables]);

  const groupColorById = useMemo(() => {
    const map = new Map<string, string>();
    for (const group of groups) if (group.color) map.set(group.id, group.color);
    return map;
  }, [groups]);

  const tableNodes: Node[] = useMemo(
    () =>
      tables.map((table) => ({
        id: table.id,
        type: 'table',
        position: table.position ?? { x: 0, y: 0 },
        data: {
          name: table.name,
          columns: table.columns,
          color: table.color,
          groupColor: table.groupId ? groupColorById.get(table.groupId) : undefined,
          isSelected: selectedTableId === table.id,
          fkColumnIds,
        },
        zIndex: 1,
      })),
    [tables, selectedTableId, fkColumnIds, groupColorById],
  );

  const groupNodes: Node[] = useMemo(
    () =>
      groups
        .map((group) => {
          const members = tables.filter((t) => t.groupId === group.id && t.position);
          if (!members.length) return null;
          const minX = Math.min(...members.map((t) => t.position!.x));
          const minY = Math.min(...members.map((t) => t.position!.y));
          const maxX = Math.max(...members.map((t) => t.position!.x + NODE_WIDTH));
          const maxY = Math.max(...members.map((t) => t.position!.y + estimateTableHeight(t.columns.length)));
          const pad = 28;
          const node: Node = {
            id: `${GROUP_PREFIX}${group.id}`,
            type: 'domainGroup',
            position: { x: minX - pad, y: minY - pad - 24 },
            style: { width: maxX - minX + pad * 2, height: maxY - minY + pad * 2 + 24 },
            data: { name: group.name, color: group.color, isSelected: selectedGroupId === group.id },
            selectable: true,
            zIndex: -1,
          };
          return node;
        })
        .filter((n): n is Node => n !== null),
    [groups, tables, selectedGroupId],
  );

  const computedNodes = useMemo(() => [...groupNodes, ...tableNodes], [groupNodes, tableNodes]);

  // Local, live-rendered node state. React Flow needs onNodesChange to apply position
  // updates frame-by-frame during a drag; without it the node only "jumps" once we write
  // the final position back to the schema store on drag-stop. We resync from the
  // schema-derived nodes whenever they change, except mid-drag (where the local state is
  // the source of truth for the node actively being moved).
  const [renderNodes, setRenderNodes] = useState<Node[]>(computedNodes);
  useEffect(() => {
    if (isDraggingRef.current) return;
    setRenderNodes(computedNodes);
  }, [computedNodes]);

  // Dragging a group must carry its member tables along with it. Groups have no
  // stored position of their own (their box is derived from member positions), so we
  // detect the group's position delta each frame and apply the same delta to its
  // members' rendered positions — the final positions are written back to the schema
  // for every member at once in handleNodeDragStop.
  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      setRenderNodes((nds) => {
        let next = applyNodeChanges(changes, nds);
        for (const change of changes) {
          if (change.type !== 'position' || !change.position) continue;
          const prevNode = nds.find((n) => n.id === change.id);
          if (!prevNode || prevNode.type !== 'domainGroup') continue;
          const dx = change.position.x - prevNode.position.x;
          const dy = change.position.y - prevNode.position.y;
          if (!dx && !dy) continue;
          const groupId = change.id.slice(GROUP_PREFIX.length);
          const memberIds = new Set(tables.filter((t) => t.groupId === groupId).map((t) => t.id));
          next = next.map((n) =>
            memberIds.has(n.id) ? { ...n, position: { x: n.position.x + dx, y: n.position.y + dy } } : n,
          );
        }
        return next;
      });
    },
    [tables],
  );

  const renderNodesRef = useRef(renderNodes);
  useEffect(() => {
    renderNodesRef.current = renderNodes;
  }, [renderNodes]);

  const edges: Edge[] = useMemo(
    () =>
      relationships.map((rel) => ({
        id: rel.id,
        type: 'relationship',
        source: rel.fromTableId,
        target: rel.toTableId,
        sourceHandle: rel.fromColumnId,
        targetHandle: rel.toColumnId,
        data: { type: rel.type, highlighted: connectedEdgeIds?.has(rel.id) ?? false },
        selected: selection?.type === 'relationship' && selection.id === rel.id,
        zIndex: connectedEdgeIds?.has(rel.id) ? 10 : 0,
      })),
    [relationships, selection, connectedEdgeIds],
  );

  useEffect(() => {
    if (selection?.type !== 'table') return;
    const table = tables.find((t) => t.id === selection.id);
    if (!table?.position) return;
    const height = estimateTableHeight(table.columns.length);
    reactFlow.setCenter(table.position.x + NODE_WIDTH / 2, table.position.y + height / 2, {
      zoom: Math.max(reactFlow.getZoom(), 0.75),
      duration: 300,
    });
  }, [selection, tables, reactFlow]);

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || !connection.sourceHandle || !connection.targetHandle) return;
      const defaultType: RefType = '>';
      addRelationship(connection.source, connection.sourceHandle, connection.target, connection.targetHandle, defaultType);
    },
    [addRelationship],
  );

  const blockedInPanMode = useCallback(() => {
    showToast('Switch to Select mode to select elements');
  }, [showToast]);

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      if (interactionMode === 'pan') {
        blockedInPanMode();
        return;
      }
      if (node.type === 'table') setSelection({ type: 'table', id: node.id });
      else if (node.type === 'domainGroup') setSelection({ type: 'group', id: node.id.slice(GROUP_PREFIX.length) });
    },
    [interactionMode, blockedInPanMode, setSelection],
  );

  const handleEdgeClick = useCallback(
    (_: React.MouseEvent, edge: Edge) => {
      if (interactionMode === 'pan') {
        blockedInPanMode();
        return;
      }
      setSelection({ type: 'relationship', id: edge.id });
    },
    [interactionMode, blockedInPanMode, setSelection],
  );

  const handlePaneClick = useCallback(() => setSelection(null), [setSelection]);

  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const closeContextMenu = useCallback(() => setContextMenu(null), []);

  const handlePaneContextMenu = useCallback(
    (event: React.MouseEvent | MouseEvent) => {
      event.preventDefault();
      const { clientX, clientY } = event as MouseEvent;
      setContextMenu({
        x: clientX,
        y: clientY,
        items: [
          { label: 'Create Table', onSelect: () => addTable() },
          { label: 'Create Group', onSelect: () => addGroup() },
          { label: 'Auto Layout', onSelect: () => autoLayout() },
          { label: 'Fit View', onSelect: () => reactFlow.fitView({ duration: 300 }) },
        ],
      });
    },
    [addTable, addGroup, autoLayout, reactFlow],
  );

  const handleNodeContextMenu = useCallback(
    (event: React.MouseEvent, node: Node) => {
      event.preventDefault();
      if (node.type === 'table') {
        setSelection({ type: 'table', id: node.id });
        setContextMenu({
          x: event.clientX,
          y: event.clientY,
          items: [
            { label: 'Duplicate Table', onSelect: () => duplicateTable(node.id) },
            { label: 'Delete Table', onSelect: () => deleteTable(node.id), danger: true },
          ],
        });
      } else if (node.type === 'domainGroup') {
        const groupId = node.id.slice(GROUP_PREFIX.length);
        setSelection({ type: 'group', id: groupId });
        setContextMenu({
          x: event.clientX,
          y: event.clientY,
          items: [{ label: 'Delete Group', onSelect: () => deleteGroup(groupId), danger: true }],
        });
      }
    },
    [setSelection, duplicateTable, deleteTable, deleteGroup],
  );

  const handleEdgeContextMenu = useCallback(
    (event: React.MouseEvent, edge: Edge) => {
      event.preventDefault();
      setSelection({ type: 'relationship', id: edge.id });
      setContextMenu({
        x: event.clientX,
        y: event.clientY,
        items: [{ label: 'Delete Relationship', onSelect: () => deleteRelationship(edge.id), danger: true }],
      });
    },
    [setSelection, deleteRelationship],
  );

  const handleNodeDragStart = useCallback(() => {
    isDraggingRef.current = true;
  }, []);

  const handleNodeDragStop: OnNodeDrag<Node> = useCallback(
    (_, node) => {
      isDraggingRef.current = false;
      if (node.type === 'table') {
        setTablePosition(node.id, node.position, true);
      } else if (node.type === 'domainGroup') {
        const groupId = node.id.slice(GROUP_PREFIX.length);
        const memberIds = new Set(tables.filter((t) => t.groupId === groupId).map((t) => t.id));
        const updates: Record<string, { x: number; y: number }> = {};
        for (const rn of renderNodesRef.current) {
          if (memberIds.has(rn.id)) updates[rn.id] = rn.position;
        }
        if (Object.keys(updates).length) setTablePositions(updates, true);
      }
    },
    [setTablePosition, setTablePositions, tables],
  );

  return (
    <div ref={containerRef} className="h-full w-full bg-canvas dark:bg-gray-950">
      <ReactFlow
        nodes={renderNodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onInit={setInstance}
        onConnect={handleConnect}
        onNodesChange={handleNodesChange}
        onNodeClick={handleNodeClick}
        onEdgeClick={handleEdgeClick}
        onPaneClick={handlePaneClick}
        onPaneContextMenu={handlePaneContextMenu}
        onNodeContextMenu={handleNodeContextMenu}
        onEdgeContextMenu={handleEdgeContextMenu}
        onNodeDragStart={handleNodeDragStart}
        onNodeDragStop={handleNodeDragStop}
        nodesDraggable={interactionMode === 'select'}
        nodesConnectable={interactionMode === 'select'}
        panOnDrag
        minZoom={0.1}
        maxZoom={2}
        onlyRenderVisibleElements={!forceRenderAll}
        elevateEdgesOnSelect
        fitView
      >
        <Background gap={20} color={theme === 'dark' ? '#2a2f3a' : '#dfe3ea'} />
        <Controls showInteractive={false} />
        <InteractionModeToggle />
        <ToastPanel />
      </ReactFlow>
      <ContextMenu state={contextMenu} onClose={closeContextMenu} />
    </div>
  );
}

export default function DiagramCanvas({ containerRef }: { containerRef: React.RefObject<HTMLDivElement> }) {
  return (
    <ReactFlowProvider>
      <FlowInner containerRef={containerRef} />
    </ReactFlowProvider>
  );
}
