'use client';

import { Play, RotateCcw, Square } from 'lucide-react';
import { useEffect, useEffectEvent, useId, useRef, useState, type ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button-variants';
import { readDraft, saveDraft } from '../drafts-store';
import type { Program, Variant } from '../program';
import { CodeEditor, type EditorHandle } from './code-editor';
import { Output } from './output';
import { useRun } from './use-run';

const AUTOSAVE_MS = 300;

export interface WorkbenchProps {
  program: Program;
  /** Off for snippets inside articles, which always open as written. */
  keepDrafts?: boolean;
  runOnOpen?: boolean;
  /** Every check passed, with code that isn't the solution given. */
  onSolved?: () => void;
  /** Shown once every check passes. */
  solvedNote?: ReactNode;
}

export default function Workbench(props: WorkbenchProps) {
  const { variants } = props.program;
  const [selected, setSelected] = useState(variants[0].id);
  const variant = variants.find(({ id }) => id === selected) ?? variants[0];
  return (
    <VariantWorkbench
      key={variant.id}
      {...props}
      variant={variant}
      switcher={
        variants.length > 1 && (
          <div role="group" aria-label="Language" className="flex gap-1">
            {variants.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === variant.id}
                onClick={() => setSelected(id)}
                className={buttonVariants({ variant: id === variant.id ? 'secondary' : 'ghost' })}
              >
                {label}
              </button>
            ))}
          </div>
        )
      }
    />
  );
}

function VariantWorkbench({
  program,
  variant,
  switcher,
  keepDrafts = true,
  runOnOpen = false,
  onSolved,
  solvedNote,
}: WorkbenchProps & { variant: Variant; switcher: ReactNode }) {
  const { tests } = program;
  const draftKey = `${program.id}:${variant.id}`;
  const [initial] = useState(() => (keepDrafts ? readDraft(draftKey) : undefined) ?? variant.code);
  const [code, setCode] = useState(initial);
  /** The given solution, or changes made on top of it, doesn't count as solving the exercise. */
  const [helped, setHelped] = useState(initial === variant.solution);
  const { state, run, stop, clear } = useRun();
  const editor = useRef<EditorHandle>(null);
  const hintId = useId();
  const running = state.status === 'running';

  const start = () => run(code, tests);
  const open = useEffectEvent(() => {
    if (runOnOpen) start();
  });
  useEffect(() => open(), []);

  const latest = useRef(code);
  /** Only changes are saved, so an untouched tab can't undo what another tab saved. */
  const saved = useRef(code);
  useEffect(() => {
    latest.current = code;
    if (!keepDrafts) return;
    const save = () => {
      if (latest.current === saved.current) return;
      saved.current = latest.current;
      saveDraft(draftKey, latest.current === variant.code ? null : latest.current);
    };
    const timer = setTimeout(save, AUTOSAVE_MS);
    window.addEventListener('pagehide', save);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', save);
      // Also when leaving within the site, before the timer has fired.
      save();
    };
  }, [code, keepDrafts, draftKey, variant.code]);

  const solved =
    tests !== null &&
    state.end === 'finished' &&
    state.cases.length === tests.cases.length &&
    state.cases.every(({ passed }) => passed);
  const reportSolved = useEffectEvent(() => {
    if (!helped) onSolved?.();
  });
  useEffect(() => {
    if (solved) reportSolved();
  }, [solved]);

  function replace(next: string) {
    clear();
    editor.current?.replace(next);
    setHelped(next === variant.solution);
  }

  const errorLine = state.lines.find(({ level, line }) => level === 'error' && line)?.line ?? null;

  return (
    <div className="bm-workbench @container overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center gap-2 border-b p-2">
        {running ? (
          <button type="button" onClick={stop} className={buttonVariants({ variant: 'outline' })}>
            <Square aria-hidden />
            Stop
          </button>
        ) : (
          <button type="button" onClick={start} className={buttonVariants()}>
            <Play aria-hidden />
            Run
          </button>
        )}
        {switcher}
        <div className="ml-auto flex flex-wrap gap-1">
          <button
            type="button"
            disabled={code === variant.code}
            onClick={() => replace(variant.code)}
            className={buttonVariants({ variant: 'ghost' })}
          >
            <RotateCcw aria-hidden />
            Start again
          </button>
          {variant.solution && (
            <button
              type="button"
              disabled={code === variant.solution}
              onClick={() => replace(variant.solution ?? '')}
              className={buttonVariants({ variant: 'ghost' })}
            >
              Show one solution
            </button>
          )}
        </div>
      </div>
      <div className="grid @3xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col border-b @3xl:border-r @3xl:border-b-0">
          <CodeEditor
            ref={editor}
            initial={initial}
            label={`${variant.label} code`}
            describedBy={hintId}
            errorLine={errorLine}
            onChange={setCode}
            onRun={start}
          />
          <p id={hintId} className="border-t px-4 py-2 text-xs text-muted-foreground">
            Cmd or Ctrl + Enter runs it. Press Escape, then Tab, to leave the editor.
          </p>
        </div>
        <div
          role="region"
          aria-label="Output"
          tabIndex={0}
          className="max-h-[32rem] min-h-40 min-w-0 overflow-y-auto"
        >
          <Output state={state} tests={tests} />
          {solved && solvedNote && <div className="border-t p-4 text-sm">{solvedNote}</div>}
        </div>
      </div>
      <p role="status" className="sr-only">
        {state.status === 'ended' &&
          (tests
            ? `${state.cases.filter(({ passed }) => passed).length} of ${tests.cases.length} checks pass`
            : `Finished, with ${state.lines.length} lines of output`)}
      </p>
    </div>
  );
}
