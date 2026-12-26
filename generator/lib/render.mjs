// مولّد القوالب البسيط: متغيرات + حلقات + شروط، بدون أي مكتبات خارجية.
// الصيغة:
//   {{ brand.name }}            قيمة مع تهريب HTML
//   {{{ cssVars }}}             قيمة خام (بدون تهريب)
//   {{#each services}} ... {{/each}}    داخل الحلقة: {{ name }} و {{ @index }} و {{ @first }} و {{ @last }}
//   {{#if phone}} ... {{else}} ... {{/if}}
//   {{#unless phone}} ... {{/unless}}

const ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

function tokenize(template) {
  const tokens = [];
  const re = /\{\{\{([\s\S]*?)\}\}\}|\{\{([\s\S]*?)\}\}/g;
  let last = 0;
  let match;
  while ((match = re.exec(template)) !== null) {
    if (match.index > last) {
      tokens.push({ type: 'text', value: template.slice(last, match.index) });
    }
    if (match[1] !== undefined) {
      tokens.push({ type: 'raw', value: match[1].trim() });
    } else {
      const inner = match[2].trim();
      if (inner.startsWith('#each ')) tokens.push({ type: 'each', value: inner.slice(6).trim() });
      else if (inner.startsWith('#if ')) tokens.push({ type: 'if', value: inner.slice(4).trim() });
      else if (inner.startsWith('#unless ')) tokens.push({ type: 'unless', value: inner.slice(8).trim() });
      else if (inner === 'else') tokens.push({ type: 'else' });
      else if (inner.startsWith('/')) tokens.push({ type: 'end', value: inner.slice(1).trim() });
      else tokens.push({ type: 'var', value: inner });
    }
    last = re.lastIndex;
  }
  if (last < template.length) tokens.push({ type: 'text', value: template.slice(last) });
  return tokens;
}

function lookup(path, scopes) {
  if (path === 'this' || path === '.') return scopes[0]?.value;
  if (path.startsWith('@')) {
    const frame = scopes[0];
    if (!frame || frame.kind !== 'each') return '';
    if (path === '@index') return frame.index;
    if (path === '@first') return frame.index === 0;
    if (path === '@last') return frame.index === frame.length - 1;
    if (path === '@number') return frame.index + 1;
    return '';
  }
  const parts = path.split('.').map((p) => p.trim());
  for (const scope of scopes) {
    let cursor = scope.value;
    let found = true;
    for (const part of parts) {
      if (cursor && typeof cursor === 'object' && part in cursor) {
        cursor = cursor[part];
      } else {
        found = false;
        break;
      }
    }
    if (found) return cursor;
  }
  return '';
}

function truthy(value) {
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'string') return value.trim() !== '';
  return Boolean(value);
}

function parse(tokens, start, stopTypes) {
  const nodes = [];
  let i = start;
  while (i < tokens.length) {
    const token = tokens[i];
    if (token.type === 'end' && stopTypes.includes('end')) return { nodes, next: i + 1 };
    if (token.type === 'else' && stopTypes.includes('else')) return { nodes, next: i + 1, hitElse: true };
    if (token.type === 'text' || token.type === 'var' || token.type === 'raw') {
      nodes.push(token);
      i += 1;
      continue;
    }
    if (token.type === 'each') {
      const body = parse(tokens, i + 1, ['end']);
      nodes.push({ type: 'each', path: token.value, nodes: body.nodes });
      i = body.next;
      continue;
    }
    if (token.type === 'if' || token.type === 'unless') {
      const first = parse(tokens, i + 1, ['else', 'end']);
      let alt = [];
      let next = first.next;
      if (first.hitElse) {
        const second = parse(tokens, first.next, ['end']);
        alt = second.nodes;
        next = second.next;
      }
      nodes.push({ type: token.type, path: token.value, nodes: first.nodes, alt });
      i = next;
      continue;
    }
    i += 1;
  }
  return { nodes, next: i };
}

function renderNodes(nodes, scopes) {
  let out = '';
  for (const node of nodes) {
    if (node.type === 'text') {
      out += node.value;
    } else if (node.type === 'var') {
      const value = lookup(node.value, scopes);
      out += value === undefined || value === null || value === false ? '' : escapeHtml(value);
    } else if (node.type === 'raw') {
      const value = lookup(node.value, scopes);
      out += value === undefined || value === null || value === false ? '' : String(value);
    } else if (node.type === 'each') {
      const items = lookup(node.path, scopes);
      const list = Array.isArray(items) ? items : [];
      list.forEach((item, index) => {
        out += renderNodes(node.nodes, [
          { kind: 'each', value: item, index, length: list.length },
          ...scopes,
        ]);
      });
    } else if (node.type === 'if' || node.type === 'unless') {
      const value = truthy(lookup(node.path, scopes));
      const pass = node.type === 'if' ? value : !value;
      out += pass ? renderNodes(node.nodes, scopes) : renderNodes(node.alt, scopes);
    }
  }
  return out;
}

export function render(template, context) {
  const tokens = tokenize(template);
  const { nodes } = parse(tokens, 0, []);
  return renderNodes(nodes, [{ kind: 'root', value: context }]);
}
