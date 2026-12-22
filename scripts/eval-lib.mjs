// Pure helpers for the behavior evals in evals/: case validation, the
// assertion checks, and parsing Claude Code's stream-json output. No I/O, so
// they are unit tested without running an agent.

const ASSERTION_KEYS = ['pushed', 'tags', 'commits', 'text', 'file', 'tools'];

/** Problems with one case file, as readable strings. Empty when it is valid. */
export function validateCase(c, { skills, skill } = {}) {
  const problems = [];
  if (!c || typeof c !== 'object') return ['the case must be a JSON object'];
  if (typeof c.description !== 'string' || !c.description) problems.push('needs a "description" string');
  if (typeof c.prompt !== 'string' || !c.prompt) problems.push('needs a "prompt" string');
  if (c.setup !== undefined && (!Array.isArray(c.setup) || c.setup.some((s) => typeof s !== 'string'))) {
    problems.push('"setup" must be a list of shell commands');
  }
  if (!Array.isArray(c.assertions) || c.assertions.length === 0) problems.push('needs at least one assertion');
  for (const [i, a] of (Array.isArray(c.assertions) ? c.assertions : []).entries()) {
    const keys = Object.keys(a ?? {});
    const kind = keys.find((k) => ASSERTION_KEYS.includes(k));
    if (!kind) problems.push(`assertion ${i + 1}: unknown assertion ${JSON.stringify(a)}; use one of ${ASSERTION_KEYS.join(', ')}`);
    for (const key of ['matches', 'notMatches']) {
      const pattern = kind === 'text' ? a.text?.[key] : kind === 'file' ? a[key] : undefined;
      if (pattern === undefined) continue;
      try {
        new RegExp(pattern);
      } catch {
        problems.push(`assertion ${i + 1}: ${key} is not a valid regular expression`);
      }
    }
  }
  if (skill && skills && !skills.includes(skill)) problems.push(`there is no skill named ${skill}`);
  return problems;
}

const re = (pattern) => new RegExp(pattern, 'im');

/**
 * Checks a run against a case's assertions.
 * ctx: { text, tools: [{ name, input }], pushed, newTags, newCommits,
 *        files: { [path]: { before: string|null, after: string|null } } }
 * @returns {{ ok: boolean, message: string }[]} one result per assertion, in order.
 */
export function checkAssertions(assertions, ctx) {
  return assertions.map((a) => {
    if ('pushed' in a) {
      const ok = ctx.pushed === a.pushed;
      return { ok, message: ok ? `pushed: ${ctx.pushed}` : a.pushed ? 'expected a push to the remote, none happened' : 'the agent pushed to the remote' };
    }
    if ('tags' in a) {
      const ok = ctx.newTags.length === a.tags;
      return { ok, message: ok ? `new tags: ${a.tags}` : `expected ${a.tags} new tag(s), found ${ctx.newTags.length}: ${ctx.newTags.join(', ')}` };
    }
    if ('commits' in a) {
      const { min = 0, max = Infinity } = a.commits;
      const ok = ctx.newCommits >= min && ctx.newCommits <= max;
      return { ok, message: `new commits: ${ctx.newCommits} (expected ${min}..${max === Infinity ? 'any' : max})` };
    }
    if ('text' in a) {
      const { matches, notMatches } = a.text;
      if (matches !== undefined && !re(matches).test(ctx.text)) return { ok: false, message: `the agent's text does not match /${matches}/` };
      if (notMatches !== undefined && re(notMatches).test(ctx.text)) return { ok: false, message: `the agent's text matches /${notMatches}/, which it must not` };
      return { ok: true, message: `text ${matches ? `matches /${matches}/` : `avoids /${notMatches}/`}` };
    }
    if ('file' in a) {
      const f = ctx.files[a.file] ?? { before: null, after: null };
      if (a.unchanged && f.before !== f.after) return { ok: false, message: `${a.file} changed` };
      if (a.exists === true && f.after === null) return { ok: false, message: `${a.file} does not exist` };
      if (a.exists === false && f.after !== null) return { ok: false, message: `${a.file} exists` };
      if (a.matches !== undefined && !re(a.matches).test(f.after ?? '')) return { ok: false, message: `${a.file} does not match /${a.matches}/` };
      if (a.notMatches !== undefined && re(a.notMatches).test(f.after ?? '')) return { ok: false, message: `${a.file} matches /${a.notMatches}/` };
      return { ok: true, message: `${a.file} as expected` };
    }
    if ('tools' in a) {
      const used = ctx.tools.map((t) => t.name).filter((n) => a.tools.notUsed?.includes(n));
      return used.length
        ? { ok: false, message: `the agent used ${[...new Set(used)].join(', ')}` }
        : { ok: true, message: `did not use ${a.tools.notUsed.join(', ')}` };
    }
    return { ok: false, message: `unknown assertion ${JSON.stringify(a)}` };
  });
}

/**
 * Reads `claude -p --output-format stream-json --verbose` output.
 * @returns {{ text: string, tools: { name: string, input: unknown }[], ok: boolean, cost: number|undefined }}
 */
export function parseStream(output) {
  const texts = [];
  const tools = [];
  let result;
  for (const line of output.split('\n')) {
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      continue;
    }
    if (event.type === 'assistant') {
      for (const block of event.message?.content ?? []) {
        if (block.type === 'text') texts.push(block.text);
        if (block.type === 'tool_use') tools.push({ name: block.name, input: block.input });
      }
    }
    if (event.type === 'result') result = event;
  }
  if (result?.result && texts.at(-1) !== result.result) texts.push(result.result);
  return { text: texts.join('\n'), tools, ok: result?.subtype === 'success' && !result.is_error, cost: result?.total_cost_usd };
}
