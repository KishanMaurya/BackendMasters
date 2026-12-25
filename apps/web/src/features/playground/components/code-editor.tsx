'use client';

import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { bracketMatching, indentOnInput, syntaxHighlighting } from '@codemirror/language';
import { EditorState, StateEffect, StateField } from '@codemirror/state';
import {
  Decoration,
  drawSelection,
  EditorView,
  highlightActiveLine,
  keymap,
  lineNumbers,
  type DecorationSet,
} from '@codemirror/view';
import { classHighlighter } from '@lezer/highlight';
import '@/styles/editor.css';
import { useEffect, useEffectEvent, useImperativeHandle, useRef, type Ref } from 'react';

export interface EditorHandle {
  /** Replaces everything, as one step the reader can undo. */
  replace: (code: string) => void;
}

const setErrorLine = StateEffect.define<number | null>();
const errorMark = Decoration.line({ class: 'bm-editor-error' });
const errorLines = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(marks, transaction) {
    let next = transaction.docChanged ? Decoration.none : marks;
    for (const effect of transaction.effects) {
      if (!effect.is(setErrorLine)) continue;
      const { doc } = transaction.state;
      const line = effect.value;
      next =
        line !== null && line <= doc.lines
          ? Decoration.set([errorMark.range(doc.line(line).from)])
          : Decoration.none;
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

export function CodeEditor({
  ref,
  initial,
  label,
  describedBy,
  errorLine,
  onChange,
  onRun,
}: {
  ref?: Ref<EditorHandle>;
  /** Read once. Use `replace` to change it later. */
  initial: string;
  label: string;
  describedBy: string;
  errorLine: number | null;
  onChange: (code: string) => void;
  onRun: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView>(null);
  const changed = useEffectEvent(onChange);
  const run = useEffectEvent(onRun);
  const start = useEffectEvent(() => ({ initial, label, describedBy }));

  useEffect(() => {
    if (!host.current) return;
    const options = start();
    const editor = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: options.initial,
        extensions: [
          keymap.of([
            {
              key: 'Mod-Enter',
              run: () => {
                run();
                return true;
              },
            },
            // Escape, then Tab, leaves the editor. CodeMirror provides that itself.
            indentWithTab,
            ...defaultKeymap,
            ...historyKeymap,
          ]),
          lineNumbers(),
          history(),
          drawSelection(),
          indentOnInput(),
          bracketMatching(),
          highlightActiveLine(),
          javascript({ typescript: true }),
          syntaxHighlighting(classHighlighter),
          errorLines,
          EditorView.contentAttributes.of({
            'aria-label': options.label,
            'aria-describedby': options.describedBy,
            // Editable text takes focus anyway. This says so to tools that look for it.
            tabindex: '0',
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) changed(update.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = editor;
    return () => {
      editor.destroy();
      view.current = null;
    };
  }, []);

  useEffect(() => {
    view.current?.dispatch({ effects: setErrorLine.of(errorLine) });
  }, [errorLine]);

  useImperativeHandle(ref, () => ({
    replace(code) {
      const editor = view.current;
      if (!editor) return;
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: code } });
      editor.focus();
    },
  }));

  return <div ref={host} className="bm-editor" />;
}
