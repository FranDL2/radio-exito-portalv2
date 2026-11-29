// Sanea el HTML del editor: solo etiquetas permitidas, sin atributos (salvo href seguro en <a> y style/atributos multimedia).
const OK = new Set(["p", "br", "strong", "b", "em", "i", "u", "h2", "h3", "blockquote", "ul", "ol", "li", "a", "mark", "figure", "figcaption", "hr", "iframe", "img", "div", "span", "font"]);
const MAP = { b: "strong", i: "em", font: "span" };
const SAFE_STYLE_PROPS = /^(color|background-color|font-family|font-size|text-align|line-height|font-weight|font-style|text-decoration|vertical-align):/i;
const DANGEROUS_CSS = /(position|display|visibility|opacity|transform|z-index|top|left|right|bottom|margin|padding|overflow|float|clear)\s*:/i;
function sanitizeStyle(style) {
  if (!style) return "";
  return style.split(";").map(function (d) { return d.trim(); }).filter(function (d) {
    if (!d) return false;
    if (DANGEROUS_CSS.test(d)) return false;
    return SAFE_STYLE_PROPS.test(d);
  }).join("; ");
}
function html(input) {
  let s = String(input || "").slice(0, 80000).replace(/<(script|style|object|embed)[\s\S]*?<\/\1\s*>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
  return s.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (m, tag, attrs) => {
    tag = tag.toLowerCase(); if (!OK.has(tag)) return "";
    const close = m[1] === "/"; const t = MAP[tag] || tag;
    if (close) return "</" + t + ">";
    if (t === "a") {
      const h = /href\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs); const url = h ? (h[2] || h[3] || "").trim() : "";
      if (!/^(https?:\/\/|mailto:|\/)/i.test(url)) return "<a>";
      return '<a href="' + url.replace(/"/g, '"') + '" target="_blank" rel="noopener nofollow">';
    }
    if (t === "iframe") {
      const src = /src\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
      const url = src ? (src[2] || src[3] || "").trim() : "";
      if (!/^https?:\/\/(www\.)?youtube(-nocookie)?\.com\/embed\//i.test(url)) return "";
      const w = /width\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
      const h = /height\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
      const allow = /allow\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
      const allowfs = /allowfullscreen/i.test(attrs);
      return '<iframe src="' + url.replace(/"/g, '"') + '"' +
        (w ? ' width="' + w[2].replace(/"/g, '"') + '"' : "") +
        (h ? ' height="' + h[2].replace(/"/g, '"') + '"' : "") +
        (allow ? ' allow="' + allow[2].replace(/"/g, '"') + '"' : "") +
        (allowfs ? ' allowfullscreen' : "") + '></iframe>';
    }
    if (t === "img") {
      const src = /src\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
      const alt = /alt\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
      const w = /width\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
      const h = /height\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
      const url = src ? (src[2] || src[3] || "").trim() : "";
      if (!url) return "";
      return '<img src="' + url.replace(/"/g, '"') + '"' +
        (alt ? ' alt="' + alt[2].replace(/"/g, '"') + '"' : ' alt=""') +
        (w ? ' width="' + w[2].replace(/"/g, '"') + '"' : "") +
        (h ? ' height="' + h[2].replace(/"/g, '"') + '"' : "") + '>';
    }
    if (t === "div" || t === "span") {
      const cls = /class\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
      const style = /style\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
      const cleanStyle = sanitizeStyle(style ? (style[2] || style[3] || "") : "");
      const classAttr = cls && (cls[2] || cls[3]) ? ' class="' + (cls[2] || cls[3]).replace(/"/g, '"') + '"' : "";
      const styleAttr = cleanStyle ? ' style="' + cleanStyle.replace(/"/g, '"') + '"' : "";
      return "<" + t + classAttr + styleAttr + ">";
    }
    const style = /style\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
    const cleanStyle = sanitizeStyle(style ? (style[2] || style[3] || "") : "");
    const styleAttr = cleanStyle ? ' style="' + cleanStyle.replace(/"/g, '"') + '"' : "";
    return "<" + t + styleAttr + ">";
  }).replace(/<(?![\/a-zA-Z])/g, "<");
}
const text = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const safeUrl = (v) => { v = String(v || "").trim(); return /^(https?:\/\/|\/)[^\s"'<>]*$/i.test(v) && !/^\/\//.test(v) ? v.slice(0, 600) : ""; };
module.exports = { html, text, safeUrl };