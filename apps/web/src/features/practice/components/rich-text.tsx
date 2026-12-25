/**
 * Text with code in backticks, which is all the marking the questions use. Ligatures are off,
 * because they draw === and == as symbols that are hard to tell apart.
 */
export function RichText({ text }: { text: string }) {
  return text.split('`').map((part, index) =>
    index % 2 === 1 ? (
      <code
        key={index}
        className="rounded border bg-muted px-1 py-0.5 font-mono text-[0.875em] [overflow-wrap:anywhere] [font-variant-ligatures:none]"
      >
        {part}
      </code>
    ) : (
      part
    ),
  );
}

export function CodeSample({ code }: { code: string }) {
  return (
    <pre
      tabIndex={0}
      className="overflow-x-auto rounded-lg border bg-background p-4 font-mono text-sm leading-6 [font-variant-ligatures:none]"
    >
      <code>{code}</code>
    </pre>
  );
}
