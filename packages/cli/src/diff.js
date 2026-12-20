// A small unified diff for skill files (a few hundred lines at most), so the
// CLI needs no dependency. Line endings are normalized first, so a CRLF
// checkout does not show every line as changed.

const toLines = (text) => {
  const t = text.replace(/\r\n/g, '\n');
  if (t === '') return [];
  return (t.endsWith('\n') ? t.slice(0, -1) : t).split('\n');
};

/** Edit script from a longest-common-subsequence table: [' ' | '-' | '+', line]. */
function editOps(a, b) {
  const lcs = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      ops.push([' ', a[i++]]);
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) ops.push(['-', a[i++]]);
    else ops.push(['+', b[j++]]);
  }
  while (i < a.length) ops.push(['-', a[i++]]);
  while (j < b.length) ops.push(['+', b[j++]]);
  return ops;
}

/** Unified diff of two texts, or '' when they are equal. */
export function unifiedDiff(oldText, newText, { oldLabel, newLabel, context = 3 }) {
  const ops = editOps(toLines(oldText), toLines(newText));
  const changed = ops.map((op, k) => (op[0] === ' ' ? -1 : k)).filter((k) => k >= 0);
  if (changed.length === 0) return '';

  // Group changes whose context windows touch or overlap into one hunk.
  const ranges = [];
  for (const k of changed) {
    const last = ranges.at(-1);
    if (last && k - last[1] <= 2 * context + 1) last[1] = k;
    else ranges.push([k, k]);
  }

  // Line numbers before each op, for the @@ headers.
  const oldAt = [];
  const newAt = [];
  let o = 1;
  let n = 1;
  for (const [type] of ops) {
    oldAt.push(o);
    newAt.push(n);
    if (type !== '+') o++;
    if (type !== '-') n++;
  }

  const out = [`--- ${oldLabel}`, `+++ ${newLabel}`];
  for (const [first, last] of ranges) {
    const from = Math.max(0, first - context);
    const to = Math.min(ops.length - 1, last + context);
    const slice = ops.slice(from, to + 1);
    const oldCount = slice.filter(([t]) => t !== '+').length;
    const newCount = slice.filter(([t]) => t !== '-').length;
    const oldStart = oldCount ? oldAt[from] : oldAt[from] - 1;
    const newStart = newCount ? newAt[from] : newAt[from] - 1;
    out.push(`@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`);
    for (const [type, line] of slice) out.push(type + line);
  }
  return out.join('\n') + '\n';
}
