# Rediseño Editorial de Portada - Parte 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rediseñar la portada de Radio Éxito con un hero compacto horizontal, grilla asimétrica de 3 columnas debajo, cinta de auspiciantes en el medio, y grilla de 3x4 de Noticias Destacadas debajo - todo usando datos de KV via `/api/public`.

**Architecture:** Eleventy (11ty) static site with Nunjucks templates, vanilla CSS/JS. The homepage (`src/index.njk`) uses components for news cards, sponsor strip, weather, dollar. Dynamic data from KV hydrates the page via `dynamic.js`. Changes touch template structure, CSS grid layouts, and JS rendering logic.

**Tech Stack:** Eleventy, Nunjucks, vanilla CSS (custom properties), vanilla JS (IIFE modules), Vercel KV for admin data.

**Spec:** `PARTE 1 (LIVIANA): REDISEÑO DE PORTADA SIN LEER ARCHIVOS GRANDES` (pasted in conversation)

## Global Constraints

- **No leer archivos grandes**: No `style.css` entero, no `dynamic.js` entero, no `package-lock.json`, no `node_modules`, no `_site`
- **Conservar intactos**: Header, carga en vivo desde `/api/public`, tooltips `data-preview`, secciones inferiores (*La radio de La Cruz*, *Métricas*, *Reseñas* con su único botón, *FAQ*), reproductor y Footer
- **Version bump**: Actualizar `?v=20261201p1` en `src/_includes/layouts/base.njk`
- **Build**: `npm run build` (0 errores), `git add .`, `git commit -m "Parte 1: Rediseño editorial de portada"`, `git push`

## Review Focus

1. **Hero en móvil**: Título "Radio Éxito 105.1" en una línea (`white-space: nowrap`) no debe romper en móvil
2. **Grilla asimétrica 2fr 1fr 1fr**: En móvil debe colapsar a 1fr sin overflow horizontal
3. **Tooltips `data-preview`**: Deben funcionar en TODAS las noticias (3 de arriba + 12 de abajo) mostrando copete + imagen
4. **Sponsors hover**: Zoom `translateY(-14px) scale(1.32)` con `overflow-y: visible !important; padding-block: 38px` no debe recortar tarjetas
5. **Noticias Destacadas 3x4**: Priorizar `destacada=true` de KV, completar con más recientes; máximo 12 tarjetas

---

### Task 1: Restructurar `src/index.njk` - Hero compacto horizontal

**Files:**
- Modify: `src/index.njk:10-27`

**Interfaces:**
- Consumes: `site.nombre`, `site.frecuencia`, `site.eslogan`
- Produces: Nuevo hero HTML que `dynamic.js` no toca (hero se mantiene estático)

- [ ] **Step 1: Write the failing test** - Verify current hero has buttons and multi-line title
- [ ] **Step 2: Replace hero section** with compact horizontal layout:
  - Izquierda: `● En vivo desde La Cruz, Corrientes` + `Radio Éxito 105.1` en **una sola línea** (`white-space: nowrap`) + subtítulo + frase rotativa
  - Derecha: Dial `105.1 MHz` compacto
  - Eliminar botones `Escuchar ahora` y `Ver programación`
- [ ] **Step 3: Verify hero renders correctly** - Run `npm run build` and check output
- [ ] **Step 4: Commit** - `git add src/index.njk && git commit -m "feat: hero compacto horizontal 1 fila"`

---

### Task 2: Restructurar `src/index.njk` - Grilla asimétrica 3 columnas debajo del Hero

**Files:**
- Modify: `src/index.njk:29-88` (reemplazar toda la sección entre hero y home-extras)

**Interfaces:**
- Consumes: `portadaNoticias` (lead + resto), `categorias`, `destacadas` (para Noticias Destacadas posteriores)
- Produces: HTML structure para grilla 2fr 1fr 1fr + sponsors + featured-news-grid

- [ ] **Step 1: Remove existing "Noticias Destacadas" section** (lines 29-40) - will move below sponsors
- [ ] **Step 2: Remove existing `#sponsors-section`** (lines 42-44) - will move to middle position
- [ ] **Step 3: Replace `#latest-coverage` portal-layout** with new asymmetric grid structure:
  ```njk
  <div class="container">
    <div class="asymmetric-grid" id="asymmetric-grid">
      <!-- Col 1 (2fr): Noticia principal Última Hora -->
      <article class="lead-story" data-reveal>
        <div class="lead-media">{% if lead.imagen %}<img...>{% endif %}</div>
        <div class="lead-content">
          <span class="card-tag-row"><span class="tag-live">...</span><span class="card-tag">...</span></span>
          <h2>{{ lead.data.title }}</h2>
          <time class="smart-date">{{ lead.date | fechaLarga }} · {{ lead.date | horaCorta }}</time>
        </div>
      </article>
      
      <!-- Col 2 (1fr): 2 noticias apiladas -->
      <div class="stacked-stories">
        {% for post in portadaNoticias.resto | limitar(2) %}
        <article class="stacked-story" data-reveal>
          <div class="stacked-media">{% if post.imagen %}<img...>{% endif %}</div>
          <div class="stacked-content">
            <span class="card-tag-row">...</span>
            <h3>{{ post.data.title }}</h3>
            <time class="smart-date">...</time>
          </div>
        </article>
        {% endfor %}
      </div>
      
      <!-- Col 3 (1fr): El tiempo + Cotización dólar -->
      <aside class="widgets-column">
        {% include "components/weather.njk" %}
        {% include "components/dollar.njk" %}
      </aside>
    </div>
  </div>
  ```
- [ ] **Step 4: Add sponsors strip BELOW asymmetric grid** (middle position)
  ```njk
  <div id="sponsors-section">
    {{ ss.sponsorStrip("home") }}
  </div>
  ```
- [ ] **Step 5: Add Noticias Destacadas BELOW sponsors** (replacing old section)
  ```njk
  <div class="container">
    <div class="section-bar">
      <h2>Noticias Destacadas</h2>
      <a class="link-arrow" href="/noticias/">Ver todas las noticias →</a>
    </div>
    <div class="featured-news-grid-12" id="featured-news-grid" data-reveal>
      <!-- Se llena vía dynamic.js desde KV (destacada + recientes) -->
    </div>
  </div>
  ```
- [ ] **Step 6: Keep `home-extras.njk` include at end** (métricas, reseñas, FAQ intactos)
- [ ] **Step 7: Verify build** - `npm run build` (0 errores)
- [ ] **Step 8: Commit** - `git add src/index.njk && git commit -m "feat: grilla asimétrica 3cols + sponsors middle + featured 3x4"`

---

### Task 3: Agregar estilos CSS para nuevo layout en `src/assets/css/style.css` (al final)

**Files:**
- Modify: `src/assets/css/style.css` (append al final)

**Interfaces:**
- Consumes: Clases del nuevo HTML en Task 2
- Produces: CSS Grid layouts, responsive breakpoints, card styles

- [ ] **Step 1: Add asymmetric grid styles** (desktop 2fr 1fr 1fr, móvil 1fr):
  ```css
  .asymmetric-grid {
    display: grid;
    grid-template-columns: 2fr 1fr 1fr;
    gap: 1.25rem;
  }
  @media (max-width: 980px) { .asymmetric-grid { grid-template-columns: 1fr; } }
  ```
- [ ] **Step 2: Add lead story styles** (imagen 16:9 limpia arriba, título grande + hora debajo, sin copete visible):
  ```css
  .lead-story { display: flex; flex-direction: column; }
  .lead-media { aspect-ratio: 16/9; border-radius: var(--r-l); overflow: hidden; }
  .lead-media img { width: 100%; height: 100%; object-fit: cover; }
  .lead-content { padding-top: 0.75rem; }
  .lead-content h2 { font-size: clamp(1.5rem, 3vw, 2.2rem); line-height: 1.15; margin: 0.25rem 0 0.5rem; }
  ```
- [ ] **Step 3: Add stacked stories styles** (2 tarjetas verticales, imagen 16:9 + badge + título + hora):
  ```css
  .stacked-stories { display: flex; flex-direction: column; gap: 1rem; }
  .stacked-story { display: flex; flex-direction: column; }
  .stacked-media { aspect-ratio: 16/9; border-radius: var(--r-m); overflow: hidden; position: relative; }
  .stacked-media img { width: 100%; height: 100%; object-fit: cover; }
  .stacked-content { padding-top: 0.5rem; }
  .stacked-content h3 { font-size: 1.05rem; line-height: 1.25; margin: 0.25rem 0 0.35rem; }
  ```
- [ ] **Step 4: Add widgets column styles** (weather + dollar apilados):
  ```css
  .widgets-column { display: flex; flex-direction: column; gap: 1.25rem; }
  .widgets-column .widget { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-m); padding: 1.25rem; }
  ```
- [ ] **Step 5: Add featured-news-grid-12 styles** (3 cols x 4 filas = 12 tarjetas):
  ```css
  .featured-news-grid-12 {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1.35rem;
  }
  @media (max-width: 1180px) { .featured-news-grid-12 { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 720px) { .featured-news-grid-12 { grid-template-columns: 1fr; gap: 1rem; } }
  .featured-news-grid-12 .card { flex-direction: column; }
  .featured-news-grid-12 .card-media { aspect-ratio: 16/9; }
  .featured-news-grid-12 .card-body { padding: 14px 16px 16px; }
  .featured-news-grid-12 .card-tag-row { position: absolute; top: 12px; left: 12px; right: 12px; z-index: 2; }
  .featured-news-grid-12 .card-tag { background: rgba(8,8,9,0.8); color: #fff; padding: 4px 10px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; }
  ```
- [ ] **Step 6: Verify sponsor hover already has correct values** - Check existing `.marquee-item:hover .sponsor-card` has `transform: translateY(-14px) scale(1.32); z-index: 50;` (per spec, z-index 50 not 30)
- [ ] **Step 7: Ensure `.marquee` has `overflow-y: visible !important; padding-block: 38px;`** - already present at line 1232
- [ ] **Step 8: Verify build** - `npm run build` (0 errores)
- [ ] **Step 9: Commit** - `git add src/assets/css/style.css && git commit -m "feat: CSS para grilla asimétrica, lead story, stacked, featured 3x4"`

---

### Task 4: Actualizar `src/assets/js/dynamic.js` - Renderizado de noticias para nuevo layout

**Files:**
- Modify: `src/assets/js/dynamic.js` (función `news()` y `card()`)

**Interfaces:**
- Consumes: `data.news` from KV
- Produces: HTML inyección en `#asymmetric-grid` (lead + 2 stacked) y `#featured-news-grid` (12 tarjetas)

- [ ] **Step 1: Update `card()` function** to ensure `data-preview` and `data-preview-img` are set on ALL cards (lead, stacked, featured):
  ```js
  var preview = n.resumen ? ' data-preview="' + esc(cleanPreview(n.resumen)) + '"' : "";
  var previewImg = n.imagen ? ' data-preview-img="' + esc(n.imagen) + '"' : "";
  ```
- [ ] **Step 2: Rewrite `news()` function** to target new containers:
  - Find `#asymmetric-grid` (new) instead of `.portal-main`
  - Build HTML for: lead story (col 1), 2 stacked stories (col 2), widgets column unchanged (col 3 uses includes)
  - Find `#featured-news-grid` and populate with up to 12 cards: prioritize `destacada=true`, fill with most recent
- [ ] **Step 3: Keep `card()` size variants** but ensure featured grid uses vertical cards (no size param = compact vertical)
- [ ] **Step 4: Ensure `after()` is called** to re-run reveal and smartDates
- [ ] **Step 5: Verify build** - `npm run build` (0 errores)
- [ ] **Step 6: Commit** - `git add src/assets/js/dynamic.js && git commit -m "feat: dynamic.js renderizado nueva portada asimétrica + featured 12"`

---

### Task 5: Actualizar versión de assets en `src/_includes/layouts/base.njk`

**Files:**
- Modify: `src/_includes/layouts/base.njk:52, 126-147`

**Interfaces:**
- Produces: Cache busting `v=20261201p1` en CSS y todos los JS

- [ ] **Step 1: Change line 52** from `v=20261128fix2` to `v=20261201p1` in stylesheet link
- [ ] **Step 2: Change lines 126-147** all script `src` attributes from `v=20261128fix2` to `v=20261201p1`
- [ ] **Step 3: Verify build** - `npm run build` (0 errores)
- [ ] **Step 4: Commit** - `git add src/_includes/layouts/base.njk && git commit -m "chore: bump asset version to v=20261201p1"`

---

### Task 6: Build, commit all, push

**Files:** (none new)

- [ ] **Step 1: Run build** - `npm run build` (debe dar 0 errores, 47+ archivos escritos)
- [ ] **Step 2: Git add all** - `git add .`
- [ ] **Step 3: Git commit** - `git commit -m "Parte 1: Rediseño editorial de portada"`
- [ ] **Step 4: Git push** - `git push`
- [ ] **Step 5: Verify production** - Check https://radio-exito-portal.vercel.app has new layout

---

## Summary

| Task | Files Modified | Key Deliverable |
|------|----------------|-----------------|
| 1 | `src/index.njk` (hero) | Hero compacto 1 fila horizontal |
| 2 | `src/index.njk` (main layout) | Grilla asimétrica 3 cols + sponsors middle + featured 3x4 below |
| 3 | `src/assets/css/style.css` (append) | CSS Grid layouts responsive |
| 4 | `src/assets/js/dynamic.js` | Render KV data to new containers |
| 5 | `src/_includes/layouts/base.njk` | Version bump `v=20261201p1` |
| 6 | - | Build + commit + push |

**Total estimated tasks: 6** — each independently testable via `npm run build`.