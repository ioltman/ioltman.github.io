import katex from './vendor/katex/katex.mjs';

// TeX is compiled to selectable HTML with a MathML accessibility equivalent.
// Cache repeated plot labels while dragging; keep the cache bounded.
const cache = new Map();
export function renderMath(element, source) {
  source = String(source);
  if (element.dataset.renderedTex === source) return;
  const tex = (element.matches('.formula, .demo-list .math') ? '\\displaystyle ' : '') + source;
  let html = cache.get(tex);
  if (!html) {
    html = katex.renderToString(tex, {throwOnError:true, strict:'error', trust:false, output:'htmlAndMathml'});
    if (cache.size >= 512) cache.delete(cache.keys().next().value);
    cache.set(tex, html);
  }
  element.innerHTML = html;
  element.dataset.renderedTex = source;
}

for (const element of document.querySelectorAll('[data-tex]')) {
  renderMath(element, element.dataset.tex);
}
