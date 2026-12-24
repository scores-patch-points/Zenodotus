// A small reader for well-formed TEI XML: a tree of { name, attrs, kids }, where
// a kid is a node or a string. Enough for a Perseus text; no schema, no
// namespaces, no external entities.

// regex-ok: XML entities (file format)
const decode = s => s.replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)) // regex-ok: XML entities
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); // regex-ok: XML entities

export function parseXml(xml) {
  const root = { name: '#root', attrs: {}, kids: [] };
  const stack = [root];
  // regex-ok: XML comments, tags and text (file format)
  for (const m of xml.matchAll(/<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g)) {
    const [, end, name, attrText, empty, text] = m;
    if (text !== undefined) { stack.at(-1).kids.push(decode(text)); continue; }
    if (!name) continue;
    if (end) {
      if (stack.at(-1).name !== name) throw new Error(`XML not well formed: </${name}> closes <${stack.at(-1).name}>`);
      stack.pop();
      continue;
    }
    const attrs = {};
    for (const [, k, a, b] of attrText.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) attrs[k] = decode(a ?? b); // regex-ok: XML attributes
    const node = { name, attrs, kids: [] };
    stack.at(-1).kids.push(node);
    if (!empty) stack.push(node);
  }
  if (stack.length !== 1) throw new Error(`XML not well formed: <${stack.at(-1).name}> is never closed`);
  return root;
}

export const nodes = (node, name) => node.kids.filter(k => k.name && (!name || k.name === name));

export function find(node, name) {
  for (const k of nodes(node)) {
    if (k.name === name) return k;
    const hit = find(k, name);
    if (hit) return hit;
  }
  return null;
}

/** Text of a node; `render(node, inner)` may return a string for a node it
 *  handles itself, or undefined to take its content as it is. */
export function textOf(node, render = () => undefined) {
  if (typeof node === 'string') return node;
  const inner = () => node.kids.map(k => textOf(k, render)).join('');
  return render(node, inner) ?? inner();
}

export const oneLine = s => s.replace(/\s+/g, ' ').trim(); // regex-ok: whitespace
