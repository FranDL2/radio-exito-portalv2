# Enhanced Editor Toolbar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expand the "Cuerpo de la nota" editor toolbar in `/admin` with editorial formatting tools (font selector, font size, text color, highlight, strikethrough, uppercase/lowercase, text alignment, key blocks, multimedia insertion, undo/redo, live word/read-time counter) and ensure the sanitizer and public renderer preserve all new styles.

**Architecture:** The admin editor uses `document.execCommand` on a `contenteditable` div. We'll extend the toolbar in `admin.js` with new button groups, add dropdowns for font/size/color, and wire up `execCommand` calls. The sanitizer (`api/_lib/sanitize.js`) must allow the new inline style attributes and elements (`<mark>`, `<figure>`, `<hr>`, `<iframe>`). The public renderer (`dynamic.js`) already injects `n.html` as-is, so it will render correctly once sanitizer passes the styles.

**Tech Stack:** Vanilla JS (ES5), Eleventy/Node backend, no framework dependencies.

**Spec:** User request (pasted above) + current code in `admin/index.html`, `admin/admin.js`, `admin/admin.css`, `api/_lib/sanitize.js`, `src/assets/js/dynamic.js`.

## Global Constraints

- Preserve existing zero-dependency vanilla JS approach (no new npm packages)
- Keep `execCommand` based editor (no migration to ProseMirror/Quill/etc)
- Sanitizer must remain strict: only allow safe attributes (`style`, `href`, `src`, `alt`, `width`, `height`, `target`, `rel`, `data-*` for YouTube)
- Color values must be validated (hex/rgb/named colors only)
- Font families: use CSS font stacks (system fonts + Google Fonts already loaded)
- YouTube embeds: convert `youtube.com/watch?v=` or `youtu.be/` URLs to responsive `<iframe>` on save
- Word/read-time counter updates live on editor input
- Vercel build must pass with 0 errors

## Review Focus

1. **Pasted HTML from Word/Google Docs** — must be cleaned to only allowed tags/styles, not break editor
2. **Very long articles (>80k chars)** — editor performance, sanitizer truncation at 80k
3. **Malicious style attributes** — e.g., `style="position:fixed;top:0;left:0;width:100%;height:100%;z-index:9999"` — must strip layout-breaking CSS
4. **YouTube URLs with parameters** — `?t=123&list=PL...` must extract video ID correctly
5. **Missing images** — broken image placeholders must not crash the renderer

---

### Task 1: Extend Sanitizer (`api/_lib/sanitize.js`)

**Files:**
- Modify: `api/_lib/sanitize.js`

**Interfaces:**
- Consumes: current `html()` function
- Produces: updated `html()` that allows new tags/attributes

- [ ] **Step 1: Write failing test for new allowed tags/attributes**

```javascript
// Test in a temp file or node REPL
const { html } = require('./api/_lib/sanitize.js');

// New inline styles should pass through
const input = '<p style="color:#F97316;font-family:Georgia;font-size:1.2rem;text-align:center;background-color:#FFF3E0">Test</p>';
const out = html(input);
console.assert(out.includes('style="color:#F97316;font-family:Georgia;font-size:1.2rem;text-align:center;background-color:#FFF3E0"'), 'style attrs lost');

// <mark>, <figure>, <figcaption>, <hr>, <iframe> should be allowed
const input2 = '<mark>highlight</mark><figure><img src="/x.jpg"><figcaption>Caption</figcaption></figure><hr><iframe src="https://www.youtube.com/embed/VIDEOID"></iframe>';
const out2 = html(input2);
console.assert(out2.includes('<mark>highlight</mark>'), 'mark lost');
console.assert(out2.includes('<figure>'), 'figure lost');
console.assert(out2.includes('<figcaption>Caption</figcaption>'), 'figcaption lost');
console.assert(out2.includes('<hr>'), 'hr lost');
console.assert(out2.includes('<iframe'), 'iframe lost');
```

- [ ] **Step 2: Run test to verify it fails** (expected: new tags stripped, style attrs removed)

- [ ] **Step 3: Implement expanded `OK` set and attribute allowlist in `api/_lib/sanitize.js`**

```javascript
// Update OK set
const OK = new Set(["p", "br", "strong", "b", "em", "i", "u", "h2", "h3", "blockquote", "ul", "ol", "li", "a", "mark", "figure", "figcaption", "hr", "iframe", "img"]);

// In the tag regex replacement, allow style attr on all tags, plus src/width/height/allow/allowfullscreen on iframe
// Validate style values: only allow color, background-color, font-family, font-size, text-align, line-height
// Strip dangerous CSS: position, display, visibility, opacity, transform, z-index, top, left, right, bottom, margin, padding (except via safe props)
```

- [ ] **Step 4: Run test to verify it passes**

- [ ] **Step 5: Commit**

---

### Task 2: Extend Admin Toolbar UI (`admin/index.html`, `admin/admin.css`)

**Files:**
- Modify: `admin/index.html` (no changes needed - toolbar rendered by JS)
- Modify: `admin/admin.css` (add styles for new toolbar controls)

**Interfaces:**
- Consumes: existing `.tb` toolbar styles
- Produces: CSS for dropdowns, color pickers, new button groups

- [ ] **Step 1: Add CSS for new toolbar elements in `admin/admin.css`**

```css
/* Toolbar dropdowns */
.tb select { min-width:140px; padding:4px 8px; background:var(--bg); border:1px solid var(--l2); border-radius:6px; font-size:.85rem; }
.tb .color-btn { width:28px; height:28px; border-radius:6px; border:1px solid var(--l2); cursor:pointer; }
.tb .color-btn.active { box-shadow:0 0 0 2px var(--a); }
.tb input[type=color] { width:28px; height:28px; border:0; border-radius:6px; padding:0; cursor:pointer; }
.tb .divider { width:1px; background:var(--l2); margin:0 6px; }
.tb .word-count { font-size:.75rem; color:var(--m); padding:0 8px; align-self:center; }
```

- [ ] **Step 2: Verify no CSS conflicts**

- [ ] **Step 3: Commit**

---

### Task 3: Implement Toolbar Logic in `admin/admin.js`

**Files:**
- Modify: `admin/admin.js` (the `editNews` function, toolbar creation, command handlers)

**Interfaces:**
- Consumes: existing `editNews` function, `execCommand` wrappers
- Produces: expanded toolbar with all requested features

- [ ] **Step 1: Define font stacks and size mapping**

```javascript
var FONTS = [
  ["system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", "Sans moderna (Sistema)"],
  ["'Merriweather', Georgia, serif", "Editorial Clásica (Merriweather)"],
  ["'Archivo', 'Arial Black', sans-serif", "Titular Impacto (Archivo)"],
  ["'IBM Plex Mono', 'Fira Mono', monospace", "Máquina de escribir"]
];
var SIZES = [
  ["0.85rem", "Chico"],
  ["1rem", "Normal"],
  ["1.15rem", "Mediano"],
  ["1.35rem", "Grande"],
  ["2rem", "Titular XL"]
];
var PRESET_COLORS = [
  ["#FFFFFF", "Blanco"], ["#E5E5E5", "Gris claro"], ["#F97316", "Naranja Radio Éxito"],
  ["#EF4444", "Rojo Urgente"], ["#FACC15", "Amarillo"], ["#22C55E", "Verde"], ["#38BDF8", "Celeste"]
];
var HILITE_COLORS = [
  ["#FFF3E0", "Resaltado Naranja"], ["#FEF9C3", "Amarillo marcador"], ["#FEF2F2", "Rojo alerta"],
  ["#F0FDF4", "Verde"], ["#EFF6FF", "Azul"], ["transparent", "Quitar resaltado"]
];
```

- [ ] **Step 2: Replace toolbar HTML generation in `editNews` (lines 103-107) with expanded version**

Create button groups separated by `.divider`:
1. **Typography**: fontName `<select>`, fontSize `<select>`
2. **Divider**
3. **Basic formats**: bold, italic, underline, strikeThrough, uppercase/lowercase (custom)
4. **Divider**
5. **Alignment**: justifyLeft, justifyCenter, justifyRight, justifyFull
6. **Divider**
6. **Structure**: h2, h3, blockquote, "Dato Clave" (custom `<div class="key-fact">`), ul, ol, hr
7. **Divider**
8. **Color**: foreColor dropdown (preset buttons + `<input type="color">`), hiliteColor dropdown (preset buttons)
9. **Divider**
10. **Media**: insertImage (custom - opens file/URL modal), insertYouTube (custom - prompt URL), createLink, unlink
11. **Divider**
12. **History**: undo, redo, clean
12. **Word counter**: live display at bottom of editor

- [ ] **Step 3: Implement command handlers for new buttons**

```javascript
// Font/Size: execCommand('fontName', false, value) / execCommand('fontSize', false, value)
// Note: fontSize uses 1-7; map to <font size="N"> then convert to span style on save
// Color: execCommand('foreColor', false, color) / execCommand('hiliteColor', false, color)
// Strike: execCommand('strikeThrough', false)
// Uppercase/Lowercase: custom - getSelection, transform text, insertNode
// Alignment: execCommand('justifyLeft/Center/Right/Full')
// Key Fact: insertHTML('<div class="key-fact" style="border-left:3px solid var(--a);background:#160b05;padding:12px 16px;margin:12px 0;border-radius:8px"><strong>Dato Clave:</strong> <span contenteditable="true">Escribí el dato aquí</span></div>')
// Horizontal Rule: execCommand('insertHorizontalRule')
// Image: reuse imageField() logic but insert <figure><img...><figcaption></figcaption></figure> at cursor
// YouTube: prompt URL, extract video ID, insertHTML('<figure class="video-container"><iframe src="https://www.youtube.com/embed/ID" allowfullscreen></iframe><figcaption></figcaption></figure>')
// Undo/Redo: execCommand('undo') / execCommand('redo')
// Word count: on editor input, count words in textContent, estimate read time (200 wpm), update footer
```

- [ ] **Step 4: Add live word/read-time counter** — create `<div class="editor-footer">` below editor, update on `input` event

- [ ] **Step 5: Ensure pasted content is cleaned** — keep existing `paste` handler (line 111) which inserts plain text

- [ ] **Step 6: Test in browser** — open `/admin`, create/edit a news item, verify all toolbar buttons work

- [ ] **Step 7: Commit**

---

### Task 4: Update YouTube Embed Handling on Save

**Files:**
- Modify: `admin/admin.js` (save handler in `editNews`, around line 120-126)

**Interfaces:**
- Consumes: editor `innerHTML`
- Produces: sanitized HTML with YouTube iframes converted from URLs

- [ ] **Step 1: Add YouTube URL → embed conversion before saving**

```javascript
function youtubeToEmbed(html) {
  return html.replace(/<p>(https?:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})[^\s]*)<\/p>/gi,
    '<figure class="video-container"><iframe src="https://www.youtube.com/embed/$4" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></figure>');
}
```

- [ ] **Step 2: Apply to `item.html` before saving to KV**

- [ ] **Step 3: Commit**

---

### Task 5: Verify Public Renderer (`dynamic.js`) Works

**Files:**
- Read/Verify: `src/assets/js/dynamic.js` (lines 70-75 where `n.html` is injected)

**Interfaces:**
- Consumes: sanitized HTML from API
- Produces: rendered article

- [ ] **Step 1: Verify line 71: `'<div class="container article-body">' + n.html` — no changes needed since sanitizer now allows the new tags/styles**

- [ ] **Step 2: Test end-to-end** — create a note with all new formats in `/admin`, publish, view on `/noticia/?s=...`, verify styles render correctly

- [ ] **Step 3: Commit**

---

### Task 6: Build and Deploy to Vercel

**Files:**
- None (uses existing `package.json` scripts)

**Interfaces:**
- Consumes: all modified files
- Produces: production deployment

- [ ] **Step 1: Run `npm run build`** — confirm 0 errors

- [ ] **Step 2: Run `vercel --prod --yes`** — deploy to production

- [ ] **Step 3: Verify live site** — check admin editor and published article

- [ ] **Step 4: Commit**