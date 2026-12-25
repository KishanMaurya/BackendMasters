'use client';

import {
  Background,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { RotateCcw, Undo2, Zap } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type DragEvent,
} from 'react';
import { buttonVariants } from '@/components/ui/button-variants';
import { ADDABLE_KINDS, COMPONENT_KINDS, COMPONENTS, type ComponentKind } from '../catalog';
import type { Challenge } from '../challenges';
import {
  connectionProblem,
  createNode,
  edgeId,
  freeSpot,
  LIMITS,
  nextId,
  nodeNames,
  sameDesign,
  type Design,
  type DesignNode,
} from '../design';
import { labKey } from '@/features/learning/library';
import { markDone } from '@/features/learning/library-store';
import { formatRate } from '../format';
import { breakingPoint, checkGoals, findingsFor, instanceCount } from '../insights';
import { saveDraft } from '../lab-store';
import type { SavedDesign } from '../saved';
import { simulate, type Fault, type Faults } from '../simulate';
import { describeMix, rpsAt, SPIKE, stepFor, TRAFFIC_MIXES, TRAFFIC_STEPS } from '../traffic';
import { COMPONENT_ICONS } from './component-icon';
import { decorateEdges, toDesign, toFlowEdges, toFlowNode, type LabNode } from './flow-model';
import { Inspector, type InspectorActions } from './inspector';
import { LabNodeView, LabViewContext } from './lab-node';
import { Findings, GoalList, Stats } from './results';
import { SavedDesigns } from './saved-designs';

const NODE_TYPES = { component: LabNodeView };
const DRAG_TYPE = 'application/x-bm-component';
const AUTOSAVE_MS = 250;
const MAX_UNDO = 50;

const isSolution = ({ solution }: Challenge, design: Design) =>
  solution !== null && sameDesign(design, solution);

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}

function subscribeToPointer(onChange: () => void) {
  const query = window.matchMedia('(pointer: coarse)');
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

export interface WorkspaceProps {
  challenge: Challenge;
  initial: Design;
  /** What `initial` replaced, so opening a saved design can be undone. */
  replaced: Design | null;
  onOpenSaved: (saved: SavedDesign) => void;
}

export function Workspace(props: WorkspaceProps) {
  return (
    <ReactFlowProvider>
      <WorkspaceView {...props} />
    </ReactFlowProvider>
  );
}

function WorkspaceView({ challenge, initial, replaced, onOpenSaved }: WorkspaceProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState<LabNode>(initial.nodes.map(toFlowNode));
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(toFlowEdges(initial));
  const [faults, setFaults] = useState<Faults>({});
  const [step, setStep] = useState(() => stepFor(challenge.traffic.rps));
  const [spiking, setSpiking] = useState(false);
  const [mixId, setMixId] = useState(TRAFFIC_MIXES[0]?.id ?? '');
  const [history, setHistory] = useState<Design[]>(replaced ? [replaced] : []);
  /** The given solution, or changes made on top of it, doesn't count as solving the challenge. */
  const [helped, setHelped] = useState(() => isSolution(challenge, initial));
  /** The last setting changed, so dragging a slider is one step to undo, not fifty. */
  const lastChange = useRef<string | null>(null);
  const [message, setMessage] = useState('');
  const canvas = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition, fitView } = useReactFlow<LabNode>();
  const trafficId = useId();

  const colorMode = useSyncExternalStore<'dark' | 'light'>(
    subscribeToTheme,
    () => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'),
    () => 'dark',
  );
  const touch = useSyncExternalStore(
    subscribeToPointer,
    () => window.matchMedia('(pointer: coarse)').matches,
    () => false,
  );

  const design = useMemo(() => toDesign(nodes, edges), [nodes, edges]);
  const mix =
    (challenge.goals === null && TRAFFIC_MIXES.find(({ id }) => id === mixId)?.mix) ||
    challenge.traffic.mix;
  const rps = rpsAt(step) * (spiking ? SPIKE : 1);

  const { simulation, findings, limit, names } = useMemo(() => {
    const traffic = { rps, mix };
    return {
      simulation: simulate(design, traffic, faults),
      findings: findingsFor(design, traffic, faults),
      limit: breakingPoint(design, mix, faults),
      names: nodeNames(design.nodes),
    };
  }, [design, faults, mix, rps]);
  // Goals are always judged at the challenge's own traffic with everything running.
  const goals = useMemo(
    () => challenge.goals && checkGoals(challenge.goals, design, challenge.traffic),
    [challenge, design],
  );
  const solved = goals?.every(({ met }) => met) ?? false;
  useEffect(() => {
    if (solved && !helped) markDone(labKey(challenge.id), true);
  }, [solved, helped, challenge]);

  const view = useMemo(
    () => ({
      reports: simulation.nodes,
      names,
      weakened: new Set(Object.keys(faults).filter((id) => faults[id] === 'one')),
    }),
    [simulation, names, faults],
  );
  const drawnEdges = useMemo(
    () => decorateEdges(edges, design, simulation),
    [edges, design, simulation],
  );
  const drawnNodes = useMemo(
    () => nodes.map((node) => ({ ...node, ariaLabel: names.get(node.id) ?? '' })),
    [nodes, names],
  );
  const selectedId = nodes.find(({ selected }) => selected)?.id;

  // Saved as you go. An untouched challenge isn't stored, so later changes to it still show.
  const latest = useRef(design);
  /** Only changes are saved, so an untouched tab can't undo what another tab saved. */
  const saved = useRef(replaced ? null : design);
  const save = useCallback(() => {
    const current = latest.current;
    if (saved.current && sameDesign(current, saved.current)) return;
    saved.current = current;
    saveDraft(challenge.id, sameDesign(current, challenge.start) ? null : current);
  }, [challenge]);
  useEffect(() => {
    latest.current = design;
    const timer = setTimeout(save, AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [design, save]);
  useEffect(() => {
    window.addEventListener('pagehide', save);
    return () => {
      window.removeEventListener('pagehide', save);
      save();
    };
  }, [save]);

  const select = useCallback(
    (id: string | null) => {
      setNodes((current) => current.map((node) => ({ ...node, selected: node.id === id })));
      setEdges((current) => current.map((edge) => ({ ...edge, selected: false })));
    },
    [setNodes, setEdges],
  );

  /** Call before changing the design. Repeated changes to one setting count once. */
  function remember(change: string | null = null) {
    if (change !== null && change === lastChange.current) return;
    lastChange.current = change;
    setHistory((past) => [...past, design].slice(-MAX_UNDO));
  }

  function show(next: Design) {
    setNodes(next.nodes.map(toFlowNode));
    setEdges(toFlowEdges(next));
    setFaults({});
    setMessage('');
    setHelped(isSolution(challenge, next));
  }

  function replaceWith(next: Design) {
    remember();
    show(next);
    // After React Flow has measured the new components.
    setTimeout(() => void fitView({ padding: 0.15 }), 50);
  }

  function undo() {
    const previous = history.at(-1);
    if (!previous) return;
    lastChange.current = null;
    setHistory((past) => past.slice(0, -1));
    show(previous);
  }

  function add(kind: ComponentKind, position?: { x: number; y: number }) {
    if (nodes.length >= LIMITS.nodes) {
      setMessage(`A design can have up to ${LIMITS.nodes} components.`);
      return;
    }
    const box = canvas.current?.getBoundingClientRect();
    const centre = box
      ? screenToFlowPosition({ x: box.left + box.width / 2 - 88, y: box.top + box.height / 2 })
      : { x: 0, y: 0 };
    const spot = freeSpot(
      nodes.map((node) => node.position),
      position ?? centre,
    );
    const id = nextId(
      kind,
      nodes.map((node) => node.id),
    );
    remember();
    const added = { ...toFlowNode(createNode(kind, id, spot)), selected: true };
    setNodes((current) => [...current.map((node) => ({ ...node, selected: false })), added]);
    setMessage(`Added ${COMPONENTS[kind].name}. Now connect it.`);
  }

  function connect(source: string, target: string) {
    const problem = connectionProblem(design, source, target);
    if (problem) {
      setMessage(problem);
      return;
    }
    remember();
    setMessage(`Connected ${names.get(source)} to ${names.get(target)}.`);
    setEdges((current) => [...current, { id: edgeId({ source, target }), source, target }]);
  }

  function setFault(id: string, fault: Fault | null) {
    setFaults(({ [id]: _, ...others }) => (fault ? { ...others, [id]: fault } : others));
  }

  function forget(ids: readonly string[]) {
    setFaults((current) =>
      Object.fromEntries(Object.entries(current).filter(([id]) => !ids.includes(id))),
    );
  }

  const actions: InspectorActions = {
    select,
    setFault,
    connect,
    change: (id, settings: Partial<DesignNode>) => {
      remember(`${id}:${Object.keys(settings).join()}`);
      setNodes((current) =>
        current.map((node) =>
          node.id === id
            ? { ...node, data: { settings: { ...node.data.settings, ...settings } } }
            : node,
        ),
      );
    },
    disconnect: (source, target) => {
      remember();
      setEdges((current) =>
        current.filter((edge) => edge.source !== source || edge.target !== target),
      );
    },
    remove: (id) => {
      remember();
      setNodes((current) => current.filter((node) => node.id !== id));
      setEdges((current) => current.filter((edge) => edge.source !== id && edge.target !== id));
      forget([id]);
    },
  };

  function drop(event: DragEvent) {
    const dropped = event.dataTransfer.getData(DRAG_TYPE);
    const kind = COMPONENT_KINDS.find((candidate) => candidate === dropped);
    if (!kind) return;
    event.preventDefault();
    add(kind, screenToFlowPosition({ x: event.clientX - 88, y: event.clientY - 30 }));
  }

  const { solution, start } = challenge;

  return (
    <div className="space-y-4">
      <div className="grid gap-6 rounded-xl border bg-card p-5 md:grid-cols-[1.3fr_1fr]">
        <div className="space-y-4">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">{challenge.name}</h2>
          <p className="max-w-xl text-muted-foreground">{challenge.brief}</p>
          {solved && (
            <div role="status" className="max-w-xl border-l-2 border-primary pl-4">
              <p className="font-medium">Every goal met.</p>
              <p className="mt-1 text-sm text-muted-foreground">{challenge.lesson}</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={sameDesign(design, start)}
              onClick={() => replaceWith(start)}
              className={buttonVariants({ variant: 'outline' })}
            >
              <RotateCcw />
              Start again
            </button>
            {solution && (
              <button
                type="button"
                disabled={sameDesign(design, solution)}
                onClick={() => replaceWith(solution)}
                className={buttonVariants({ variant: 'ghost' })}
              >
                Show one solution
              </button>
            )}
          </div>
        </div>
        {goals ? (
          <div>
            <h3 className="mb-3 font-mono text-xs text-muted-foreground">Goals</h3>
            <GoalList results={goals} />
          </div>
        ) : (
          <div className="space-y-1.5">
            <label htmlFor={`${trafficId}-mix`} className="font-mono text-xs text-muted-foreground">
              Kind of traffic
            </label>
            <select
              id={`${trafficId}-mix`}
              value={mixId}
              onChange={(event) => setMixId(event.target.value)}
              className="h-9 w-full rounded-lg border bg-background px-2 text-sm"
            >
              {TRAFFIC_MIXES.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div role="group" aria-label="Add a component" className="flex flex-wrap gap-2">
        {ADDABLE_KINDS.map((kind) => {
          const Icon = COMPONENT_ICONS[kind];
          return (
            <button
              key={kind}
              type="button"
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData(DRAG_TYPE, kind);
                event.dataTransfer.effectAllowed = 'copy';
              }}
              onClick={() => add(kind)}
              title={COMPONENTS[kind].summary}
              className={buttonVariants({ variant: 'outline' })}
            >
              <Icon aria-hidden className="text-primary" />
              {COMPONENTS[kind].name}
            </button>
          );
        })}
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-3">
          <div
            ref={canvas}
            onDragOver={(event) => {
              if (event.dataTransfer.types.includes(DRAG_TYPE)) event.preventDefault();
            }}
            onDrop={drop}
            onKeyDown={(event) => {
              if (event.key !== 'z' || event.shiftKey || !(event.metaKey || event.ctrlKey)) return;
              event.preventDefault();
              undo();
            }}
            className="bm-flow h-[24rem] overflow-hidden rounded-xl border bg-card sm:h-[27rem]"
          >
            <LabViewContext value={view}>
              <ReactFlow<LabNode>
                colorMode={colorMode}
                nodes={drawnNodes}
                edges={drawnEdges}
                nodeTypes={NODE_TYPES}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeDragStart={() => remember()}
                onBeforeDelete={async () => {
                  remember();
                  return true;
                }}
                onNodesDelete={(deleted) => forget(deleted.map(({ id }) => id))}
                onConnect={({ source, target }: Connection) => connect(source, target)}
                isValidConnection={({ source, target }) =>
                  connectionProblem(design, source, target) === null
                }
                onConnectEnd={(_, { isValid, fromNode, toNode }) => {
                  if (isValid || !fromNode || !toNode) return;
                  setMessage(connectionProblem(design, fromNode.id, toNode.id) ?? '');
                }}
                deleteKeyCode={['Backspace', 'Delete']}
                multiSelectionKeyCode={null}
                selectionKeyCode={null}
                fitView
                fitViewOptions={{ padding: 0.15 }}
                minZoom={0.25}
                maxZoom={1.5}
                // On touch screens a finger scrolls the page, and the buttons zoom.
                panOnDrag={!touch}
                zoomOnScroll={false}
                zoomOnPinch
                preventScrolling={false}
                aria-label="Your architecture"
              >
                <Background gap={24} size={1} className="opacity-40" />
                <Controls showInteractive={false} orientation="horizontal" position="top-left" />
              </ReactFlow>
            </LabViewContext>
          </div>
          <div className="flex min-h-8 items-center justify-between gap-4">
            <p role="status" className="text-sm text-muted-foreground">
              {message}
            </p>
            <button
              type="button"
              disabled={history.length === 0}
              onClick={undo}
              className={buttonVariants({ variant: 'ghost' })}
            >
              <Undo2 />
              Undo
            </button>
          </div>

          <div className="flex flex-wrap items-end gap-4 rounded-xl border bg-card p-4">
            <div className="min-w-56 flex-1">
              <label htmlFor={trafficId} className="flex flex-wrap justify-between gap-2 text-sm">
                <span>
                  Traffic <span className="text-muted-foreground">({describeMix(mix)})</span>
                </span>
                <span className="font-mono">{formatRate(rps)} requests/s</span>
              </label>
              <input
                id={trafficId}
                type="range"
                min={0}
                max={TRAFFIC_STEPS.length - 1}
                value={step}
                onChange={(event) => setStep(event.target.valueAsNumber)}
                aria-valuetext={`${rpsAt(step)} requests a second`}
                className="mt-3 w-full accent-primary"
              />
            </div>
            <button
              type="button"
              aria-pressed={spiking}
              onClick={() => setSpiking((current) => !current)}
              className={buttonVariants({ variant: spiking ? 'default' : 'outline', size: 'lg' })}
            >
              <Zap />
              {SPIKE}× spike
            </button>
          </div>

          <Stats
            success={simulation.success}
            latencyMs={simulation.latencyMs}
            limit={limit}
            instances={instanceCount(design)}
          />
          <Findings findings={findings} onSelect={select} />
        </div>

        <div className="space-y-4">
          <Inspector
            design={design}
            selected={design.nodes.find(({ id }) => id === selectedId)}
            report={selectedId ? simulation.nodes.get(selectedId) : undefined}
            fault={selectedId ? faults[selectedId] : undefined}
            actions={actions}
          />
          <SavedDesigns
            challenge={challenge.id}
            design={design}
            onOpen={(saved) =>
              saved.challenge === challenge.id ? replaceWith(saved.design) : onOpenSaved(saved)
            }
          />
        </div>
      </div>
    </div>
  );
}
