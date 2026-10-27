/**
 * The extra {names} a message may use, which the owner made up in the same list
 * row: a command's options, a workflow's counters. The schema says where to look
 * (`variablesFrom`); this reads them out of the draft as it is being edited.
 * Free of React so the tests can import it directly.
 */

export interface RowVariableSource {
  path: string;
  description: string;
  sample: string;
}

export interface RowVariable {
  name: string;
  description: string;
  sample: string;
}

/** The same shape a message fills; anything else is sent as typed. */
const NAME = /^[a-zA-Z][a-zA-Z0-9]*(?:_[a-zA-Z0-9]+)*$/;

/** The row a field sits in: the first list entry of its path, or the whole draft for a field outside any list. */
function rowFor(root: Record<string, unknown>, fieldPath: string): unknown {
  const head = /^[^.[\]]+\[\d+\]/.exec(fieldPath)?.[0];
  if (!head) return root;
  const match = /^([^[]+)\[(\d+)\]$/.exec(head);
  const list = match ? root[match[1]!] : undefined;
  return Array.isArray(list) && match ? list[Number(match[2])] : undefined;
}

function valuesAt(row: unknown, path: string): string[] {
  let current: unknown[] = [row];
  for (const key of path.split(".")) {
    const next: unknown[] = [];
    for (const item of current) {
      if (typeof item !== "object" || item === null) continue;
      const found = (item as Record<string, unknown>)[key];
      if (Array.isArray(found)) next.push(...found);
      else if (found !== undefined) next.push(found);
    }
    current = next;
  }
  return current.filter((value): value is string => typeof value === "string");
}

const joined = new WeakMap<object, Map<string, RowVariable[]>>();

/**
 * The variables a message already has plus the ones made up in its row. The same
 * array comes back while nothing changed, so a control that remembers its variables
 * by identity is not redone on every keystroke elsewhere in the form.
 */
export function withRowVariables(base: RowVariable[], sources: readonly RowVariableSource[] | undefined, root: Record<string, unknown>, fieldPath: string): RowVariable[] {
  if (!sources || sources.length === 0) return base;
  const extra = rowVariables(root, fieldPath, sources).filter((made) => !base.some((own) => own.name === made.name));
  if (extra.length === 0) return base;
  const key = JSON.stringify(extra);
  let byKey = joined.get(base);
  if (!byKey) joined.set(base, (byKey = new Map()));
  let list = byKey.get(key);
  if (!list) byKey.set(key, (list = [...base, ...extra]));
  return list;
}

/** Each name once, in the order found, skipping blanks and anything a message could not use as a {name}. */
export function rowVariables(root: Record<string, unknown>, fieldPath: string, sources: readonly RowVariableSource[]): RowVariable[] {
  const row = rowFor(root, fieldPath);
  if (row === undefined) return [];
  const found: RowVariable[] = [];
  for (const source of sources) {
    for (const name of valuesAt(row, source.path)) {
      if (!NAME.test(name) || found.some((entry) => entry.name === name)) continue;
      found.push({ name, description: source.description, sample: source.sample });
    }
  }
  return found;
}
