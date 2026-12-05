/**
 * Lightweight, string/comment-aware TypeScript type annotation stripper for
 * running TypeScript DSA solutions in the browser/WebView sandbox without
 * bundling the full TypeScript compiler.
 */

type TokenKind = 'code' | 'string' | 'comment';

interface Segment {
  kind: TokenKind;
  text: string;
}

function splitStringsAndComments(source: string): Segment[] {
  const segments: Segment[] = [];
  let i = 0;
  let codeStart = 0;
  const len = source.length;

  const flushCode = (end: number) => {
    if (end > codeStart) {
      segments.push({ kind: 'code', text: source.slice(codeStart, end) });
    }
  };

  while (i < len) {
    const ch = source[i];
    const next = source[i + 1];

    // Single-line comment
    if (ch === '/' && next === '/') {
      flushCode(i);
      const start = i;
      i += 2;
      while (i < len && source[i] !== '\n') i++;
      segments.push({ kind: 'comment', text: source.slice(start, i) });
      codeStart = i;
      continue;
    }

    // Multi-line comment
    if (ch === '/' && next === '*') {
      flushCode(i);
      const start = i;
      i += 2;
      while (i < len && !(source[i] === '*' && source[i + 1] === '/')) i++;
      i = Math.min(len, i + 2);
      segments.push({ kind: 'comment', text: source.slice(start, i) });
      codeStart = i;
      continue;
    }

    // Quoted strings and simple template literals
    if (ch === '"' || ch === "'" || ch === '`') {
      flushCode(i);
      const quote = ch;
      const start = i;
      i++;
      while (i < len) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      segments.push({ kind: 'string', text: source.slice(start, i) });
      codeStart = i;
      continue;
    }

    i++;
  }

  flushCode(len);
  return segments;
}

function stripTypeAnnotationsInCode(code: string): string {
  let out = code;

  // Remove top-level `interface Foo { ... }` and `type Foo = ...;`
  out = out.replace(/^\s*(?:export\s+)?interface\s+\w+(?:<[^>{}]*>)?\s*(?:extends[^{]*)?\{[\s\S]*?\}\s*/gm, '');
  out = out.replace(/^\s*(?:export\s+)?type\s+\w+(?:<[^>]*>)?\s*=\s*[^;\n]+;?\s*/gm, '');

  // Remove access/readonly modifiers in classes & constructors
  out = out.replace(/\b(?:public|private|protected|readonly)\s+(?=[A-Za-z_$])/g, '');

  // Remove class property declarations like `capacity: number;` or `cache: Map<number, number>;`
  out = out.replace(
    /(^\s*|(?<=[{;])\s*)([A-Za-z_$][\w$]*)\??\s*:\s*(?:Record<[^;\n]*>|Map<[^;\n]*>|Set<[^;\n]*>|Array<[^;\n]*>|[A-Za-z_$][\w$.<>|\s[\]?&]*)\s*;/gm,
    '$1/* field $2 */;'
  );

  // Remove generic type arguments on constructor/function calls: `new Map<number, number>()` -> `new Map()`
  out = out.replace(
    /\b(new\s+[A-Za-z_$][\w$]*|[A-Za-z_$][\w$]*)\s*<\s*[A-Za-z_$][\w$.[\]\s,|&<>]*>\s*(?=\()/g,
    '$1'
  );

  // Remove function return types: `): number[] {` or `): void {` -> `) {`
  out = out.replace(
    /\)\s*:\s*(?:Record<[^>{}]*>|Map<[^>{}]*>|Set<[^>{}]*>|Array<[^>{}]*>|[A-Za-z_$][\w$.<>[\]|&\s]*)\s*(?=\{|=>)/g,
    ') '
  );

  // Remove parameter type annotations inside `(...)`: `(nums: number[], target: number)`
  out = out.replace(/\(([^()]*)\)/g, (_full, inner: string) => {
    // Only strip if it looks like a parameter list or simple args (avoid breaking object literals inside parens)
    if (inner.includes('{') && inner.includes('}') && !inner.includes('function')) {
      // Still strip simple `: Type` before `,` or `)` if not inside `{...}`
      return `(${inner})`;
    }
    const cleanedParams = inner.replace(
      /([A-Za-z_$][\w$]*)\??\s*:\s*(?:Record<[^,)=]*>|Map<[^,)=]*>|Set<[^,)=]*>|Array<[^,)=]*>|[A-Za-z_$][\w$.<>[\]|&\s]*)(?=\s*(?:,|=|$))/g,
      '$1'
    );
    return `(${cleanedParams})`;
  });

  // Remove variable declaration type annotations: `const map: Record<string, string> = ...`
  out = out.replace(
    /\b(const|let|var)\s+([A-Za-z_$][\w$]*)\s*:\s*(?:Record<[^=;]*>|Map<[^=;]*>|Set<[^=;]*>|Array<[^=;]*>|[A-Za-z_$][\w$.<>[\]|&\s]*?)\s*(?==)/g,
    '$1 $2 '
  );

  // Remove `as Type` assertions
  out = out.replace(/\s+\bas\s+(?:const|[A-Za-z_$][\w$.<>[\]|&]*(?:<[^>;,)]*>)?)/g, '');

  // Remove TypeScript postfix non-null assertions `expr!` (not `!=` or `!==` or `!expr`)
  out = out.replace(/([A-Za-z0-9_$)\]])!(?!=)/g, '$1');

  return out;
}

export function stripTypeScriptTypes(source: string): string {
  const segments = splitStringsAndComments(source);
  return segments
    .map((seg) => (seg.kind === 'code' ? stripTypeAnnotationsInCode(seg.text) : seg.text))
    .join('');
}
