import type { PropertyChangeEvent, PropertyValue } from '../../events';
import { childIndent, insertBlockLines } from '../blockInsert';
import { insertDirectProperty, replacePropertyValue } from '../edits/propertyValues';
import { escapeSflString } from '../format';
import {
  findDirectProperty,
  findOwnerBlock,
  type LineRange,
  type PropertyPath,
  type PropertySpan,
  parsePropertyPath,
  resolveBlocks,
} from '../scanner';
import { growListElement, replaceListElement } from './listElement';

const NESTED_STYLE_DEPTH = 2;

export function applyPropertyChange(sfl: string, event: PropertyChangeEvent): string {
  const path = parsePropertyPath(event.path);
  if (path === null || !isWritableValue(event.value)) {
    return sfl;
  }

  const lines = sfl.split('\n');
  const owner = findOwnerBlock(lines, event.owner.id);
  if (owner === null) {
    return sfl;
  }

  const range = resolveBlocks(lines, owner, path.blocks);
  if (range === null) {
    return insertMissingBlocks(lines, owner, path, event) ?? sfl;
  }

  const span =
    findDirectProperty(lines, range, path.property.name) ??
    findDirectProperty(lines, range, path.property.name, NESTED_STYLE_DEPTH);
  if (span === null) {
    const indent = childIndent(lines, range);
    if (path.property.indices.length === 1) {
      const [index] = path.property.indices;
      const items = growListElement('[]', index, formatValue(event.value, undefined, event.quote));
      if (items === null) {
        return sfl;
      }
      insertDirectProperty(lines, range, indent, path.property.name, items);
      return lines.join('\n');
    }
    if (path.property.indices.length > 0) {
      return sfl;
    }
    insertDirectProperty(lines, range, indent, path.property.name, formatValue(event.value, undefined, event.quote));
    return lines.join('\n');
  }

  const current = readSpan(lines, span);
  const next =
    path.property.indices.length > 0
      ? replaceIndexed(current, path.property.indices, event)
      : formatValue(event.value, current, event.quote);
  if (next === null) {
    return sfl;
  }

  replacePropertyValue(lines, span, next);
  return lines.join('\n');
}

// A block named without an id, such as `style`, is written when the owner does not have it yet.
function insertMissingBlocks(
  lines: string[],
  owner: LineRange,
  path: PropertyPath,
  event: PropertyChangeEvent,
): string | null {
  if (path.property.indices.length > 0) {
    return null;
  }
  let range = owner;
  let depth = 0;
  for (const block of path.blocks) {
    const next = resolveBlocks(lines, range, [block]);
    if (next === null) {
      break;
    }
    range = next;
    depth++;
  }
  const missing = path.blocks.slice(depth);
  if (missing.some(block => block.id !== undefined)) {
    return null;
  }
  const entry = `${path.property.name}: ${formatValue(event.value, undefined, event.quote)}`;
  if (range.start === range.end) {
    const line = lines[range.start];
    const closeAt = line.lastIndexOf('}');
    if (closeAt === -1 || new RegExp(`[{;]\\s*${missing[0].name}\\s*\\{`).test(line)) {
      return null;
    }
    const inline = missing.reduceRight((inner, block) => `${block.name} { ${inner} }`, entry);
    const before = line.slice(0, closeAt).replace(/\s+$/, '');
    const separator = /\{$/.test(before) ? ' ' : '; ';
    lines[range.start] = `${before}${separator}${inline} }${line.slice(closeAt + 1)}`;
    return lines.join('\n');
  }
  insertBlockLines(lines, range, base => [
    ...missing.map((block, step) => `${base}${'    '.repeat(step)}${block.name} {`),
    `${base}${'    '.repeat(missing.length)}${entry}`,
    ...missing.map((_, step) => `${base}${'    '.repeat(missing.length - 1 - step)}}`),
  ]);
  return lines.join('\n');
}

function isWritableValue(value: PropertyValue): boolean {
  if (typeof value === 'number') {
    return Number.isFinite(value);
  }
  if (typeof value === 'object') {
    return value.length > 0 && value.every(entry => Number.isFinite(entry));
  }
  return true;
}

function readSpan(lines: string[], span: PropertySpan): string {
  if (span.line === span.endLine) {
    return lines[span.line].slice(span.start, span.end);
  }
  const first = lines[span.line].slice(span.start);
  const middle = lines.slice(span.line + 1, span.endLine);
  return [first, ...middle, lines[span.endLine].slice(0, span.end)].join('\n');
}

function replaceIndexed(text: string, indices: readonly number[], event: PropertyChangeEvent): string | null {
  const [head, ...rest] = indices;
  let failed = false;

  const result = replaceListElement(text, head, current => {
    if (rest.length === 0) {
      return withSpacing(current, formatValue(event.value, current, event.quote, true));
    }
    const inner = replaceIndexed(current, rest, event);
    if (inner === null) {
      failed = true;
      return current;
    }
    return inner;
  });

  if (result !== null) {
    return failed ? null : result;
  }
  return rest.length === 0 ? growListElement(text, head, formatValue(event.value, undefined, event.quote)) : null;
}

function withSpacing(current: string, value: string): string {
  const spacing = current.match(/^(\s*)[\s\S]*?(\s*)$/);
  return `${spacing?.[1] ?? ''}${value}${spacing?.[2] ?? ''}`;
}

function formatValue(
  value: PropertyValue,
  current: string | undefined,
  quote: boolean | undefined,
  indexed = false,
): string {
  if (typeof value === 'object') {
    return value.map(String).join(', ');
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  if (typeof value === 'number') {
    return String(value);
  }
  return shouldQuote(current, quote, indexed) ? `"${escapeSflString(value)}"` : value;
}

function shouldQuote(current: string | undefined, quote: boolean | undefined, indexed: boolean): boolean {
  if (quote !== undefined) {
    return quote;
  }
  const trimmed = current?.trim();
  if (trimmed === undefined || trimmed.startsWith('"')) {
    return true;
  }
  return indexed && trimmed === 'none';
}
