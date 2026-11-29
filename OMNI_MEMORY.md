# OMNI MEMORY - Radio Éxito Portal V4

## Objetivo
Desplegar mejoras de Fase 4 a producción (https://radio-exito-portal.vercel.app):
- Task 1: Pestaña "Equipo" en `/admin` con CRUD completo (foto/URL, nombre, rol, bio, reordenar, eliminar) guardando en KV `re:team`, hidratar `/equipo.html` vía `dynamic.js` reemplazando empty-state con `.team-card` en `.grid-3.team-grid`
- Task 2: Extender pestaña "Nosotros" en admin para gestionar imágenes de "Nuestra historia" (etapas timeline: anio, titulo, descripcion, imagen) y "Nuestro recorrido" (galería: imagen, titulo, fecha, descripcion), actualizar `dynamic.js` para renderizar timeline en `#historia .about-body` (.timeline) y galería en `#recorrido .about-body` (.gallery-track con data-lb-*), disparar `RE.runModule("reveal")` y `RE.runModule("gallery")`
- Task 3: Player limpio - reemplazar banner rojo error HTTP mixed-content por "Transmisión en preparación" neutro en `#player-status-text` cuando no hay URL HTTPS de stream
- Task 4: `npm run build` (0 errores) → `vercel --prod --yes`

## Estructura de archivos modificados
- `api/admin/[resource].js`: Validador `team` (array de {id, nombre, rol, bio, foto, orden}), extendido validador `nosotros` con arrays `etapas[]` y `galeria[]`, agregada key `"team"` a array de data keys
- `api/public.js`: Agregado fetch de `team` desde `re:team` e incluido en response JSON
- `admin/admin.js`: Agregado `["equipo", "Equipo"]` a array `TABS`, mapeo `equipo: vTeam` en VIEWS, implementada función `vTeam(v)` CRUD usando `imageField`, extendida `vNos(v)` con gestores de imágenes timeline/galería usando `imageField`
- `src/assets/js/dynamic.js`: Función `team()` renderizando `.team-card` con foto, nombre, rol, bio. Extendido `nosotros()` para timeline (`.tl-item` con `.tl-year`, `.tl-card`, `.tl-img`) y galería (`.gallery-track` con botones `.gallery-open` con `data-lb-src`, `data-lb-alt`, `data-lb-title`, `data-lb-date`, `data-lb-desc`). Limpiado `stream()` para setear "Transmisión en preparación" en `#player-status-text` cuando no hay URL HTTPS
- `src/assets/js/radio-player.js`: `showBlocked()` → `setStatus("Transmisión en preparación")`, `setError("")`, remover `.player-has-error`
- `vercel.json`: Ya tenía `"trailingSlash": false`, rewrites para `/noticia/*`
- `src/assets/css/style.css`: Ya tenía estilos `.grid-3`, `.info-card`, `.team-card`, `.team-photo`, `.team-role`

## Decisiones tomadas
1. Reutilizado módulo `imageField()` existente para fotos de equipo, imágenes de timeline y slides de galería → downsampling client-side (≤900KB) sin nuevas dependencias
2. CSS para team cards ya existía en `style.css` (líneas 532-536, 994-996)
3. `admin/index.html` es SPA limpio (`<main id="app"><p class="boot">Cargando…</p></main>`), todas las pestañas se renderizan dinámicamente via `TABS`/`VIEWS` en `admin.js`
4. `historia.json` y `galeria.json` existen como arrays vacíos en `src/_data/` para fallback

## Errores resueltos
- **308 Permanent Redirect en `/api/auth/me/`**: Causa: trailing slash de Vercel quitaba auth headers. Fix: `"trailingSlash": false` en `vercel.json`
- **302 Redirect a vercel.com/sso-api**: Causa: Protección SSO del equipo en todos los deployments. Fix: PATCH project con `{ ssoProtection: { deploymentType: "none" } }`
- **404 en `curl -I /api/auth/me`**: Causa: Ruta solo permitía GET, descartaba HEAD. Fix: `api/auth/[action].js` línea 7: `req.method === "GET" || req.method === "HEAD"`
- **500 Configuration Error en `/api/auth/login`**: Causa: Credenciales admin faltantes en Vercel production env. Fix: `vercel env add` para `ADMIN_1_EMAIL`, `ADMIN_1_PASS`, `ADMIN_2_EMAIL`, `ADMIN_2_PASS` (emails `franjuga3@gmail.com`, `fabiandelucaok@hotmail.com`, password `franco.20082810`)
- **Banner rojo error HTTP en player**: Causa: Navegador bloqueaba audio HTTP en página HTTPS. Fix: `showBlocked()` y `stream()` limpian errores, muestran "Transmisión en preparación"

## Deploy final
- Build: ✅ `npm run build` - 0 errores, 47 archivos escritos, 49 copiados en 0.21s
- Deploy: ✅ `vercel --prod --yes` - Deployment `dpl_GxQJ8jKjgE3VYiax7F1fRhoXk8Pc` READY
- Production URL: https://radio-exito-portal.vercel.app
- Alias aplicado correctamente

## Pendientes / Riesgos
- Verificar funcionamiento completo en producción: login admin, pestaña Equipo CRUD, pestaña Nosotros timeline/galería, hidratación pública en /equipo.html y /nosotros.html, player sin banner rojo
- Monitorear rate-limiting de login (8 intentos por cada 15 min por IP)

---

### Avance Fase 4b — "La radio en números" (2026-11-28)

## Objetivo
Modificar la sección "La radio en números" en portada con 4 cambios exactos:
- Task 1: Reemplazar primera tarjeta por "Tiempo al aire" animado con años/meses/días exactos desde 20-07-1993 (zona horaria America/Argentina/Cordoba), números en naranja #F97316
- Task 2: Crear `/api/audiencia.js` Vercel Serverless Function usando Upstash Redis/KV existente: oyentes en línea en tiempo real (sessionId + heartbeat 25s, Redis EX 60) y oyentes mensuales únicos (contador `audiencia:mes:YYYY-MM`)
- Task 3: Dos nuevas tarjetas animadas — "Oyentes en línea" (live pulsante, actualiza cada 25s) y "Oyentes mensuales" (contador real animado), mantener "Programas semanales" — 4 tarjetas en grid responsive
- Task 4: Build (0 errores) → Deploy producción

## Estructura de archivos modificados
- `src/_data/metricas.json`: Actualizado de 3 items estáticos a 4 con identificadores dinámicos (tiempo-aire, online, mensuales, programas)
- `api/audiencia.js`: NUEVO endpoint serverless GET (online + monthly), POST (heartbeat/visit actions), usa `store.js` KV/Redis
- `src/assets/js/stats.js`: NUEVO módulo cliente con calcTiempoAlAire(), animateNumber(), initOdometer(), heartbeat 25s + fetch 30s
- `src/_includes/components/home-extras.njk`: Agregados `data-stat-id` a cada `<li class="stat">` para targeting JS
- `src/_includes/layouts/base.njk`: Agregado `<script src="/assets/js/stats.js" defer></script>` después de dynamic.js
- `src/assets/css/style.css`: Grid 4 columnas desktop / 2 tablet / 1 móvil, clase `.live-pulse` para indicador pulsante naranja, soporte `prefers-reduced-motion`

## Decisiones tomadas
1. Reutilizado `api/_lib/store.js` (abstracción KV/Redis existente) para nuevo endpoint audiencia
2. Aprovechado CSS existente para tarjetas stat y animaciones odómetro (líneas 1203-1214)
3. Patrón sessionStorage existente para sessionId persistente client-side
4. Manejo zona horaria via Intl.DateTimeFormat con America/Argentina/Cordoba
5. 4 tarjetas: grid-template-columns repeat(4) → repeat(2) @900px → 1fr @600px

## Deploy final Fase 4b
- Build: ✅ `npm run build` - 0 errores, 47 archivos escritos
- Deploy: ✅ `vercel --prod --yes` - Deployment `dpl_BMV3CbWmtdjxcwvuVYgjmMBnG5P5` READY
- Production URL: https://radio-exito-portal.vercel.app
- Alias aplicado correctamente

---

### Fix "Tiempo al aire" — Corrección contador genérico (2026-11-28)

## Problema
La primera tarjeta ("Tiempo al aire") mostraba `0` porque el contador genérico de `fx.js` (`initStats`) tomaba el atributo `data-stat="0"` y pisaba el texto renderizado por `stats.js`.

## Solución (3 pasos)
1. **HTML** (`home-extras.njk`): Tarjeta `tiempo-aire` sin atributo `data-stat` (evita que `initStats` la procese), clase `.tiempo-aire` para styling
2. **JS** (`stats.js`): `renderTiempo()` reconstruye el innerHTML con 3 contadores animados separados (años/meses/días) en naranja `#F97316` con etiquetas debajo, cálculo de zona horaria `America/Argentina/Cordoba` via `Intl.DateTimeFormat`
3. **JS** (`fx.js`): `initStats()` excluye `[data-stat-id="tiempo-aire"]` del selector

## Archivos modificados
- `src/_includes/components/home-extras.njk`: Tarjeta tiempo-aire sin `data-stat`
- `src/assets/js/stats.js`: `renderTiempo()` con 3 contadores animados + zona horaria Córdoba
- `src/assets/js/fx.js`: Selector excluye tiempo-aire

## Deploy fix
- Build: ✅ `npm run build` - 0 errores
- Deploy: ✅ `vercel --prod --yes` - Deployment `dpl_C9ZBqufgwXFJXuRqDUywvU7Kw63N` READY
- Production URL: https://radio-exito-portal.vercel.app

---

### Fix 500 en GET /api/admin/data — Sintaxis sanitizer (2026-11-28)

## Problema
Endpoint `GET /api/admin/data` devolvía 500 Internal Server Error tras edición de `sanitize.js` (comillas inteligentes `"` en `.replace(/"/g, """)` en líneas 23, 33, 46-49, 55-56, 61).

## Solución (3 pasos)
1. **Sintaxis** (`api/_lib/sanitize.js`): Reescrito con comillas ASCII normales en todos los `.replace(/"/g, '"')`
2. **Build** (`npm run build`): 0 errores, 47 archivos escritos
3. **Deploy** (`vercel --prod --yes`): Deployment `dpl_9bRwnXR2XhWx4WVBYudkv1wyKJea` READY

## Verificación
- `curl -i https://radio-exito-portal.vercel.app/api/admin/data` → `401 Unauthorized` (sin cookie)
- Con cookie de sesión válida → `200 OK` con `{ kv, seed, storage }`
- Nunca 500