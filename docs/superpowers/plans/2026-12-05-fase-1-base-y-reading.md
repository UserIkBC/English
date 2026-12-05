# Fase 1 — Base de la app y práctica de Reading: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Una PWA instalable en iPhone y usable en el ordenador. Debe tener el diseño aprobado, la barra de pestañas, un banco de contenido validado automáticamente y la práctica completa de los 9 tipos de Reading de Linguaskill, con corrección explicada y estadísticas guardadas en el dispositivo. Todo publicado gratis desde GitHub en Vercel.

**Architecture:**
- **Next.js (App Router)** en TypeScript.
- **Contenido como JSON versionado** en `content/`, validado con Zod. Lo valida un test (y por tanto el build) y se sirve como estático.
- **Progreso del usuario local-first** en IndexedDB (Dexie). La sincronización entre dispositivos llega en la Fase 6; esta fase no tiene servidor de datos.
- **Estilos:** CSS Modules más variables CSS para los temas. Así la personalización (Fase 6) solo cambia variables.

**Tech Stack:** Next.js (última estable vía `create-next-app`), React, TypeScript, Zod, Dexie, Vitest + Testing Library + fake-indexeddb, Playwright (un smoke test), Vercel Hobby, GitHub.

**Spec:** `docs/2026-12-05-app-ingles-design.md`

## Fases del proyecto (contexto)

Este plan es la **Fase 1**. Las demás tendrán su propio plan cuando toque, en este orden porque el examen es la prioridad (§1 y §9 del diseño):

1. **Base + Reading** (este plan).
2. **Listening:** generación local de voz y los 6 tipos de tarea.
3. **Simulacros adaptativos** con nota orientativa y reserva de ítems.
4. **Vocabulario:** FSRS, 6 formas de repaso, 3 niveles y Legal English.
5. **Historias:** lector, diccionario integrado, portadas SVG y cuaderno.
6. **Cuenta y sincronización** (passkey + Postgres gratuito), personalización, exportar/importar y Speaking.

**Producción de contenido:** las tandas del banco se trabajan en paralelo, en sesiones aparte, sobre los esquemas que fija la Task 2 de este plan.

## Global Constraints

- **Coste cero:** ningún servicio de pago, ninguna dependencia que requiera clave de API, ninguna llamada de IA en tiempo de ejecución.
- **Idioma de la interfaz:** español. Contenido de ejercicios: inglés. Textos de interfaz en "sentence case", sin signos de exclamación.
- **Diseño (§6):**
  - fondo `#FAF8F5`, texto `#1D1B18`;
  - acentos `#2F5D50` (principal), `#B5552E` y `#2C4A73`;
  - títulos y lectura en serifa `"New York", ui-serif, Georgia, serif`;
  - interfaz en `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif`;
  - modo oscuro automático (`prefers-color-scheme`);
  - nada infantil: sin emojis, mascotas ni confeti.
- **Barra de pestañas, exactamente:** Hoy · Leer · Vocab · Examen · Notas.
- **Niveles de ítem:** `"B1" | "B2" | "C1" | "C2"`.
- **Formatos de Reading:** exactamente los de §8 del diseño (número de huecos, preguntas y opciones).
- **Móvil:**
  - ancho mínimo soportado 375 px;
  - objetivos táctiles de al menos 44 px;
  - nada de arrastrar y soltar (todo se elige tocando);
  - respeta las zonas seguras del iPhone (`env(safe-area-inset-*)`).
- **Sistema:** Windows + PowerShell; Node 24.

## Review Focus

1. **Huecos abiertos escritos en el iPhone:** el teclado pone mayúscula inicial, apóstrofo tipográfico (’), espacios sobrantes o un punto final. Se espera que *"Don’t "* cuente igual que *"don't"*. Test en la Task 3.
2. **Banco agotado para un tipo y nivel:** el usuario ha hecho todos los ítems. Se espera que la app lo diga y vuelva a ofrecer los ítems, empezando por los fallados, sin pantalla vacía ni error. Test en la Task 4.
3. **IndexedDB no disponible** (navegación privada o almacenamiento bloqueado). Se espera que la práctica funcione igual, que el progreso no se guarde y que aparezca un aviso discreto, sin bloquear la app. Test en la Task 4.
4. **Comprobar sin haber respondido todo:** se espera un aviso en línea indicando qué falta, sin corregir a medias. Test en la Task 5.
5. **Ítems reservados para simulacros** (`reserved: true`): no deben aparecer nunca en la práctica, porque inflarían la nota de la Fase 3. Test en la Task 4.

---

### Task 0: Requisitos previos (los hace el usuario, guiado)

Git no está instalado en el equipo. Pide permiso al usuario antes de instalar nada.

- [ ] **Step 1:** Instalar Git, con aprobación del usuario: `winget install --id Git.Git -e`. Verificar con `git --version`.
- [ ] **Step 2:** El usuario crea (o confirma) su cuenta gratuita de GitHub, y una cuenta gratuita de Vercel iniciando sesión con GitHub. Claude no introduce contraseñas.
- [ ] **Step 3:** Instalar GitHub CLI, con aprobación: `winget install --id GitHub.cli -e`. El usuario ejecuta `gh auth login` él mismo.

### Task 1: Esqueleto, diseño y barra de pestañas

**Files:**
- Create: proyecto con `npx create-next-app@latest ingles --ts --app --eslint --src-dir --no-tailwind --import-alias "@/*" --yes`
- Create: `src/styles/tokens.css` (variables de color, tipografía, radios y espaciado; claro y oscuro)
- Modify: `src/app/layout.tsx` (idioma `es`, tokens, `viewport-fit=cover`, `TabBar`)
- Create: `src/components/TabBar.tsx` + `TabBar.module.css`
- Create: `src/app/page.tsx` (Hoy), `src/app/leer/page.tsx`, `src/app/vocab/page.tsx`, `src/app/notas/page.tsx` (marcadores "Próximamente"), `src/app/examen/page.tsx`
- Create: `src/components/ui/` → `LargeTitle.tsx`, `GroupedList.tsx` (listas agrupadas estilo iOS), `Button.tsx`
- Test: `src/components/TabBar.test.tsx`; config `vitest.config.ts` (jsdom, alias `@`)

**Interfaces:**
- Produces:
  - `<TabBar />`: resalta la pestaña activa según `usePathname()`.
  - `<LargeTitle title subtitle? />`
  - `<GroupedList><GroupedList.Row href? icon label detail? /></GroupedList>`
  - `<Button variant="primary"|"secondary">`
  - Tokens CSS: `--bg`, `--surface`, `--text`, `--text-2`, `--hair`, `--accent`, `--accent-2`, `--accent-3`, `--font-serif`, `--font-ui`, `--radius-card` (14px), `--radius-row` (10px).

- [ ] **Step 1:** Crear el proyecto con el comando de arriba. Leer `node_modules/next/dist/docs/` para las APIs de la versión instalada. Añadir `vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom`. Script `"test": "vitest run"`.
- [ ] **Step 2: Test que falla:** `TabBar.test.tsx`.

```tsx
it("muestra las cinco pestañas en orden", () => {
  render(<TabBar />);
  expect(screen.getAllByRole("link").map(l => l.textContent))
    .toEqual(["Hoy", "Leer", "Vocab", "Examen", "Notas"]);
});
it("marca como actual la pestaña de la ruta", () => {
  mockPathname("/examen/reading/r-mc-5");
  render(<TabBar />);
  expect(screen.getByRole("link", { name: "Examen" })).toHaveAttribute("aria-current", "page");
});
```

- [ ] **Step 3:** `npm test`. Debe fallar (TabBar no existe).
- [ ] **Step 4:** Implementar los tokens, el layout, `TabBar` (fijo abajo, translúcido con `backdrop-filter`, con padding `env(safe-area-inset-bottom)`, iconos SVG de línea en línea, rutas `/`, `/leer`, `/vocab`, `/examen`, `/notas`) y los componentes `ui/`. Implementar las páginas marcador. "Hoy" muestra un saludo con `LargeTitle` y una lista agrupada con acceso a Examen.
- [ ] **Step 5:** `npm test` pasa. `npm run build` termina sin errores.
- [ ] **Step 6:** Commit: `feat: esqueleto, tokens de diseño y barra de pestañas`

### Task 2: Esquemas de contenido de Reading y validador

**Files:**
- Create: `src/content/schema/reading.ts`
- Create: `src/content/load.ts`
- Create: `content/reading/<tipo>.json` (uno por tipo, 9 archivos), cada uno con **3 ítems de muestra reales** (niveles variados; al menos uno C1) escritos por el implementador según §8
- Create: `scripts/validate-content.ts` + script `"validate:content": "tsx scripts/validate-content.ts"`
- Test: `src/content/schema/reading.test.ts`, `src/content/bank.test.ts`

**Interfaces:**
- Produces (en `reading.ts`):
  - `type Level = "B1"|"B2"|"C1"|"C2"`
  - `type ReadingType` con los IDs y su significado según §8 del diseño:

    | ID | Tipo |
    |---|---|
    | `"r-short-mc"` | §8.1 |
    | `"r-gap-mc-1"` | §8.2 |
    | `"r-gap-mc-5"` | §8.3 |
    | `"r-open-gap-5"` | §8.4 |
    | `"r-mc-5"` | §8.5 |
    | `"r-mc-2"` | §8.6 |
    | `"r-missing-para"` | §8.7 |
    | `"r-missing-sentence"` | §8.8 |
    | `"r-multi-match"` | §8.9 |

  - `READING_TYPES: { id: ReadingType; nombre: string; descripcion: string; consejo: string }[]`, en el orden de §8.
  - `readingItemSchema`: unión discriminada por `type` de Zod. Exporta `type ReadingItem`.
- Produces (en `load.ts`): `getReadingItems(type?: ReadingType): ReadingItem[]` (solo servidor; importa los JSON).

**Campos comunes** de todo ítem:
- `id: string`, único en todo el banco, con formato `^[a-z0-9-]+$`;
- `type`;
- `level: Level`;
- `reserved?: boolean` (por defecto `false`);
- `source: "bank"`.

**Campos por tipo.** Los huecos se marcan en el texto como `{{1}}`…`{{n}}`:

| Tipo | Campos |
|---|---|
| `r-short-mc` | `text`, `options` (exactamente 3), `answer` (0-2), `explanation` |
| `r-gap-mc-1` | `sentence` (contiene exactamente un `{{1}}`), `options` (3-4), `answer`, `explanation` |
| `r-gap-mc-5` | `title?`, `text` (contiene `{{1}}`…`{{5}}`, cada uno una vez), `gaps` (exactamente 5, cada uno con `options` (3-4), `answer` y `explanation`) |
| `r-open-gap-5` | `title?`, `text` (`{{1}}`…`{{5}}`), `gaps` (exactamente 5, cada uno con `accepted` (string[] de al menos 1) y `explanation`) |
| `r-mc-5` / `r-mc-2` | `title?`, `text`, `questions` (exactamente 5 / 2, cada una con `prompt`, `options` (3-4), `answer` y `explanation`) |
| `r-missing-para` | `title?`, `text` (`{{1}}`…`{{5}}`), `options` (exactamente 6), `answers` (5 índices distintos en rango), `explanations` (5) |
| `r-missing-sentence` | igual que `r-missing-para`, pero con `options` (exactamente 8) |
| `r-multi-match` | `texts` (exactamente 4, cada uno con `label` "A"-"D", `title?` y `body`), `prompts` (5-10, cada uno con `text`, `answer` (0-3) y `explanation`) |

- [ ] **Step 1: Tests que fallan:** `reading.test.ts`. Un ítem válido mínimo por tipo pasa, y estos casos son rechazados (`safeParse(...).success === false`):
  - `r-short-mc` con 4 opciones;
  - `r-gap-mc-5` con 4 huecos o con `{{3}}` repetido en el texto;
  - `r-missing-para` con 5 opciones o con `answers` repetidos (`[0,0,1,2,3]`);
  - `answer` fuera de rango;
  - `level: "A2"`.
- [ ] **Step 2:** `npm test`. Debe fallar.
- [ ] **Step 3:** Implementar los esquemas. Las reglas cruzadas (marcadores del texto = número de huecos, índices en rango, respuestas distintas) van con `superRefine`.
- [ ] **Step 4: Test del banco:** `bank.test.ts` carga todos los `content/reading/*.json` y comprueba:
  - que todos pasan el esquema;
  - que los `id` son únicos en todo el banco;
  - que cada archivo solo contiene ítems de su tipo.

  Escribir los 27 ítems de muestra hasta que pase. Así un contenido mal formado rompe `npm test` y el build.
- [ ] **Step 5:** `npm test` y `npm run validate:content` pasan. Este último imprime un recuento por tipo y nivel.
- [ ] **Step 6:** Commit: `feat: esquemas y banco validado de Reading`

### Task 3: Corrección de respuestas

**Files:**
- Create: `src/exam/grade.ts`
- Test: `src/exam/grade.test.ts`

**Interfaces:**
- Produces:
  - `type ReadingResponse` por tipo:
    - `r-short-mc` y `r-gap-mc-1`: `number | null`;
    - tipos de 5/2 preguntas, huecos y emparejar: `(number|null)[]`;
    - `r-open-gap-5`: `string[]`.
  - `grade(item: ReadingItem, response: ReadingResponse): { correct: number; total: number; perPart: boolean[] }`
  - `normalizeOpenAnswer(s: string): string`
  - `isComplete(item: ReadingItem, response: ReadingResponse): { complete: boolean; missing: number[] }`. `missing` lleva los números de hueco o pregunta, empezando en 1.

- [ ] **Step 1: Tests que fallan:**

```ts
expect(normalizeOpenAnswer("  Don’t. ")).toBe("don't");
expect(normalizeOpenAnswer("WHICH")).toBe("which");
expect(grade(openGapItem /* gap 1 accepted ["which","that"] */, ["That ", "", "", "", ""]).perPart[0]).toBe(true);
expect(grade(missingParaItem /* answers [2,0,5,1,3] */, [2,0,5,3,1])).toEqual({ correct: 3, total: 5, perPart: [true,true,true,false,false] });
expect(grade(shortMcItem /* answer 1 */, 1)).toEqual({ correct: 1, total: 1, perPart: [true] });
expect(isComplete(mc5Item, [0, null, 2, null, 1])).toEqual({ complete: false, missing: [2, 4] });
expect(isComplete(openGapItem, ["a", " ", "c", "d", "e"]).missing).toEqual([2]);
```

- [ ] **Step 2:** `npm test`. Debe fallar.
- [ ] **Step 3:** Implementar. `normalizeOpenAnswer`: convierte ’ y ‘ a `'`, recorta, quita la puntuación final `.,;:!?`, colapsa espacios y pasa a minúsculas.
- [ ] **Step 4:** `npm test` pasa.
- [ ] **Step 5:** Commit: `feat: corrección de ítems de Reading`

### Task 4: Progreso local y selección del siguiente ítem

**Files:**
- Create: `src/progress/db.ts` (Dexie)
- Create: `src/progress/attempts.ts`
- Create: `src/exam/pick.ts`
- Test: `src/progress/attempts.test.ts` (con `fake-indexeddb/auto`), `src/exam/pick.test.ts`

**Interfaces:**
- Produces:
  - `type Attempt = { id?: number; itemId: string; type: ReadingType; level: Level; correct: number; total: number; at: number }`
  - `recordAttempt(a: Omit<Attempt,"id">): Promise<boolean>`: devuelve `false` (sin lanzar error) si el almacenamiento no está disponible.
  - `getAttempts(): Promise<Attempt[]>`: devuelve `[]` si no hay almacenamiento.
  - `storageAvailable(): Promise<boolean>`
  - `statsByType(attempts: Attempt[]): Record<ReadingType, { items: number; accuracy: number | null }>`. `accuracy` es la suma de `correct` entre la suma de `total`, redondeada a entero en porcentaje.
  - `pickNext(items: ReadingItem[], attempts: Attempt[], opts: { level?: Level; excludeId?: string }): { item: ReadingItem | null; cycled: boolean }`

- [ ] **Step 1: Tests que fallan (`pick.test.ts`):**
  - Nunca devuelve ítems con `reserved: true`.
  - Prioriza los ítems no vistos.
  - Respeta `level`.
  - Si todos se han visto, devuelve `cycled: true` y prioriza el de peor último resultado (`correct/total` más bajo), luego el más antiguo.
  - Si no hay ningún ítem del nivel, devuelve `{ item: null, cycled: false }`.
  - No repite `excludeId` salvo que sea el único.
- [ ] **Step 2: Tests que fallan (`attempts.test.ts`):**
  - Guarda y lee intentos.
  - `statsByType` calcula `accuracy`; con 0 intentos da `null`.
  - Con `indexedDB` eliminado del global (simulando navegación privada), `recordAttempt` devuelve `false` y `getAttempts` devuelve `[]`, sin lanzar errores.
- [ ] **Step 3:** `npm test`. Deben fallar.
- [ ] **Step 4:** Implementar. `pickNext` elige al azar entre los candidatos empatados, usando `Math.random`. En los tests se fija con `vi.spyOn(Math, "random")`.
- [ ] **Step 5:** `npm test` pasa.
- [ ] **Step 6:** Commit: `feat: progreso local y selección de ítems`

### Task 5: Pantallas de práctica de Reading

**Files:**
- Create: `src/app/examen/page.tsx`: "Examen" con `LargeTitle`, sección "Reading" en `GroupedList` con los 9 tipos (nombre, nº de ítems y % de acierto) y sección "Listening" marcada "Próximamente".
- Create: `src/app/examen/reading/[type]/page.tsx`: servidor. Carga los ítems del tipo; 404 si el tipo no existe; `generateStaticParams` con los 9 tipos.
- Create: `src/exam/PracticeSession.tsx` (cliente): selector de nivel ("Todos", B1, B2, C1, C2), ítem actual, botón "Comprobar", corrección, botón "Siguiente".
- Create: `src/exam/renderers/` → `ChoiceList.tsx`, `GappedText.tsx` (huecos tocables), `OpenGapText.tsx`, `SlotPicker.tsx` (para párrafos y frases que faltan: tocar un hueco y luego una opción; las opciones usadas quedan atenuadas), `MatchTable.tsx`, y `ReadingRenderer.tsx` (despacha según `type`).
- Create: `src/exam/TypeInfo.tsx`: hoja plegable "Cómo es esta tarea" con `descripcion` y `consejo`.
- Test: `src/exam/PracticeSession.test.tsx`, `src/exam/renderers/*.test.tsx`

**Interfaces:**
- Consumes: `READING_TYPES`, `ReadingItem` (Task 2); `grade`, `isComplete` (Task 3); `pickNext`, `recordAttempt`, `getAttempts`, `storageAvailable` (Task 4).
- Produces: `<PracticeSession type={ReadingType} items={ReadingItem[]} />`

- [ ] **Step 1: Tests que fallan (`PracticeSession.test.tsx`, con ítems de muestra y `fake-indexeddb`):**
  - Al pulsar "Comprobar" sin responder se muestra `Responde la pregunta 2 y la 4 antes de comprobar` (formato: "Responde la(s) pregunta(s)/el hueco…" con los números de `missing`) y no se revela la corrección.
  - Tras responder todo y comprobar, cada parte muestra "Correcto" o "Incorrecto", la respuesta correcta y su `explanation`, y se llama a `recordAttempt` una vez.
  - Si `pickNext` devuelve `cycled: true`, aparece el aviso `Has completado todos los ejercicios de este nivel. Repasamos empezando por los que fallaste.`
  - Si devuelve `item: null`, aparece `Aún no hay ejercicios de este nivel` y un botón "Ver todos los niveles".
  - Si `storageAvailable()` es `false`, aparece `Tu progreso no se guardará en este navegador` y la práctica sigue funcionando.
- [ ] **Step 2: Tests que fallan (renderers):**
  - `OpenGapText`: los inputs tienen `autocapitalize="off"`, `autocorrect="off"`, `spellcheck={false}` y `inputMode="text"`.
  - `SlotPicker`: tocar el hueco 1 y luego la opción C asigna C al 1. Una opción ya usada no se puede asignar a otro hueco sin liberar antes el primero.
- [ ] **Step 3:** `npm test`. Deben fallar.
- [ ] **Step 4:** Implementar. Requisitos de diseño:
  - texto en `--font-serif`, 17px, interlineado 1.6;
  - corrección con iconos de check y x más texto; nunca solo color;
  - correcto en `--accent`, incorrecto en `--accent-2`;
  - sin animaciones llamativas: transición de 150 ms en la revelación.
- [ ] **Step 5:** `npm test` pasa y `npm run build` también.
- [ ] **Step 6: Smoke test e2e:** con Playwright en viewport 375×812, `e2e/reading.spec.ts` abre `/examen`, entra en "Párrafos que faltan", responde y comprueba. Ejecutar con `npx playwright test`; debe pasar.
- [ ] **Step 7:** Commit: `feat: práctica de los 9 tipos de Reading`

### Task 6: PWA instalable

**Files:**
- Create: `src/app/manifest.ts`. Nombre "English", `short_name` "English", `display: "standalone"`, `background_color` y `theme_color` `#FAF8F5`, `start_url` `/`.
- Create: `public/icons/` (192, 512, maskable 512; `apple-touch-icon` 180). Icono sobrio: monograma serif sobre `#2F5D50`.
- Create: `public/sw.js`. Service worker sencillo: precache del shell; estrategia stale-while-revalidate para páginas y `/_next/static`. Seguir la guía PWA de la documentación de Next incluida en `node_modules/next/dist/docs/`.
- Create: `src/components/RegisterSW.tsx` (registra solo en producción)
- Modify: `src/app/layout.tsx`: metadatos `appleWebApp` (`capable`, `statusBarStyle: "default"`, título) y `themeColor` claro y oscuro.
- Test: `e2e/pwa.spec.ts`

- [ ] **Step 1: Test que falla:** `e2e/pwa.spec.ts`. GET `/manifest.webmanifest` devuelve `display: "standalone"` y los iconos 192 y 512. La página incluye `link[rel="apple-touch-icon"]`.
- [ ] **Step 2:** `npx playwright test e2e/pwa.spec.ts`. Debe fallar.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm run build; npm start`, luego `npx playwright test`. Todo pasa. Comprobar manualmente en Chrome DevTools > Application que el SW está activo y que, tras cargar una vez, `/examen` abre sin conexión.
- [ ] **Step 5:** Commit: `feat: PWA instalable con soporte sin conexión`

### Task 7: Publicar desde GitHub en Vercel

Necesita la Task 0. Crear el repositorio y conectar Vercel son acciones en cuentas del usuario: confirmar con él antes de cada una.

- [ ] **Step 1:** `git init`. Añadir `.gitignore` (el de create-next-app, más `.vercel`, `.env*` y `test-results`). Primer commit si no existe.
- [ ] **Step 2:** Con la confirmación del usuario: `gh repo create ingles --private --source . --push`.
- [ ] **Step 3:** El usuario, en vercel.com (plan Hobby), pulsa "Add New Project", importa `ingles` desde GitHub y despliega con la configuración por defecto. Claude le guía paso a paso.
- [ ] **Step 4: Verificación:** abrir la URL `*.vercel.app`.
  - En el ordenador, la práctica funciona.
  - En el iPhone, Safari > Compartir > "Añadir a pantalla de inicio" abre a pantalla completa, con la barra de pestañas respetando la zona inferior.
  - Un push nuevo a `main` despliega solo.
- [ ] **Step 5:** Documentar en `README.md`, en español: cómo ejecutar (`npm run dev`), cómo probar (`npm test`, `npx playwright test`), cómo validar contenido y cómo publicar (push a `main`). Commit y push.
