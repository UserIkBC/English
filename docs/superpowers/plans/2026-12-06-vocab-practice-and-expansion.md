# Más vocabulario + práctica personalizable — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ampliar el banco de vocabulario a unas 1.500 entradas etiquetadas por tema y crear `/vocab/practice`, una práctica libre con filtros, dos tipos de pregunta nuevos y filtros guardados en la cuenta.

**Architecture:**
- El esquema de vocabulario gana `topics`, tres categorías nuevas y `root`/`family`. El verbo y las partículas de los phrasal verbs se derivan del término.
- `questions.ts` gana `applicableModes` y los modos `particle` y `form`.
- Un módulo puro, `practice.ts`, filtra y arma la sesión.
- La página de práctica reutiliza la vista de preguntas extraída de `ReviewSession`.
- Los filtros viajan como preferencia en la sincronización de vocabulario. Para ello hay una tabla nueva en Dexie (v5) y otra en Postgres.

**Tech Stack:** Next.js 16 App Router (cache-components), React 19, TypeScript, Zod 4, Dexie 4, Vitest + Testing Library + fake-indexeddb, Playwright, Neon Postgres.

**Spec:** `docs/superpowers/specs/2026-12-06-vocab-practice-and-expansion-design.md`. Su §10 recoge las decisiones posteriores a la revisión del constructor.

## Global Constraints

- **Coste cero:** sin servicios de pago ni APIs de IA.
- **Idioma:**
  - la interfaz, entera en inglés;
  - `translation` y `spanishLaw`, en español;
  - `definition`, `notes`, `misuse.why` y los ejemplos, en inglés.
- **Ids y Dexie:**
  - los ids actuales del banco no cambian;
  - Dexie pasa a v5 solo añadiendo `prefs: "&key"`.
- **Query string:** se lee en el cliente con `useSearchParams` dentro de `<Suspense>`, nunca con `searchParams` de servidor (modo cache-components). Tras añadir rutas, `npx next typegen`.
- **TDD:** cada cambio de comportamiento lleva su test, que se ve fallar primero. Al cerrar cada tarea:
  - `npx vitest run` en verde;
  - `npx tsc --noEmit` limpio;
  - `npm run validate:content` dice «Contenido válido.»;
  - en `npx eslint .` solo quedan los 2 errores antiguos (AccountPanel, TodayHeader).
- **Commits:** terminan con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Se trabaja en `main`. Para subir: `git pull --rebase origin main; git push` desde la pestaña de terminal.
- **Sin Python en la máquina:** los scripts auxiliares son `.mjs` en el scratchpad.
- **Calidad del contenido:**
  - la calidad manda sobre el número;
  - cada categoría nueva o ampliada llega al menos al 60 % de su objetivo;
  - en el contenido nuevo, como mucho un 20 % de B2.

## Review Focus

1. **Filtros que no coinciden con nada.** Cero entradas → Start desactivado y un mensaje que nombra el último filtro cambiado. No debe aparecer una sesión vacía ni un error. *Test: Task 6, «zero matches disables Start and names the last filter».*
2. **Ningún tipo elegido encaja.** Por ejemplo, solo `form` con phrasal verbs seleccionados. Start desactivado con «No exercise of the chosen types fits these entries». *Test: Task 4 `buildPractice` + Task 6.*
3. **Query string inválida o desconocida.** Por ejemplo, `?category=nope&verb=zzz`: se ignoran los valores desconocidos y la página no rompe. *Test: Task 6, `parsePracticeParams`.*
4. **Preferencia guardada corrupta o de una versión anterior.** Un objeto sin `modes` o con una categoría que ya no existe se fusiona sobre los valores por defecto descartando lo inválido. *Test: Task 4, `sanitizeFilters`.*
5. **Entrada cuya partícula no se localiza en la frase.** Por ejemplo, un ejemplo con «gets round to» y la partícula en otra palabra. `particle` no se ofrece y no hay hueco en el sitio equivocado. *Test: Task 3.*

---

### Task 1: Esquema — temas, categorías nuevas y partículas

**Files:**
- Modify:
  - `src/content/schema/vocab.ts`;
  - `src/content/validate.ts` (unicidad global de términos con la excepción `exit`);
  - `src/vocab/labels.ts`;
  - `src/vocab/items.ts` (`VocabItem` gana `topics?`, `root?`, `family?`; `bankIdForTerm` se queda con la primera entrada);
  - `public/sw.js` (lista `VOCAB_CATEGORIES`, sin subir versión todavía).
- Test:
  - `src/content/schema/vocab.test.ts`;
  - `src/content/vocabBank.test.ts`;
  - `src/vocab/items.test.ts`.

**Interfaces — Produces:**
- `TOPICS = ["work-business","money","law","communication","emotions-character","relationships","society-politics","health","technology","travel-daily-life"] as const`, `type Topic`.
- `VOCAB_CATEGORIES` gana, en este orden al final: `"confusable","dependent-preposition","word-formation"`.
- `PARTICLES` (lista cerrada, en este orden): `up down off out in on over through away back across along around about by for into after ahead apart forward together with aside round from to`.
- `PREPOSITIONS` (para `dependent-preposition`): `on of to for with in at about from by into against over between`.
- `phrasalParts(term: string): { verb: string; particles: string[] }`.
- Campos de entrada:
  - `topics?: Topic[]` (1–3; opcional en esta tarea, obligatorio en la Task 2);
  - `root?: string`;
  - `family?: string[]`.
- `TOPIC_LABEL: Record<Topic,string>`, con las etiquetas exactas de la spec §6.1 (`"Work & business"`, `"Money & finance"`, `"Law"`, `"Communication"`, `"Emotions & character"`, `"Relationships"`, `"Society & politics"`, `"Health"`, `"Technology"`, `"Travel & daily life"`).
- `CATEGORY_LABEL` añade:
  - `confusable: "Commonly confused words"`;
  - `"dependent-preposition": "Dependent prepositions"`;
  - `"word-formation": "Word formation"`.

- [ ] **Step 1: Write the failing tests** en `vocab.test.ts`:
  - `phrasalParts("come up with")` → `{ verb: "come", particles: ["up","with"] }`;
  - `phrasalParts("hold someone to account")` → `{ verb: "hold", particles: ["to"] }`;
  - `phrasalParts("set aside")` → `{ verb: "set", particles: ["aside"] }`;
  - con el esquema:
    - un `phrasal-verb` cuyo término es `"stem"` (sin partícula) falla con el mensaje `"phrasal verbs need a particle"`;
    - un `legal` con `topics: ["money"]` falla con `"legal entries need the law topic"`;
    - un `word-formation` sin `root` falla con `"word-formation entries need root"`;
    - un `collocation` con `root` falla con `"root is only for word-formation"`;
    - un `confusable` sin `confusables` falla con `"confusable entries need confusables"`;
    - un `dependent-preposition` cuyo término termina en `"up"` falla con `"must end in a preposition"`;
    - `topics: []` falla.

  En `items.test.ts`: con dos entradas de prueba con el mismo término, `bankIdForTerm` devuelve la primera. Para probarlo, extraer `firstIdByTerm(entries)` puro y comprobar que no devuelve la última.

  En `vocabBank.test.ts`: cambiar la prueba de unicidad para que exija términos únicos en todo el banco, salvo la lista `ALLOWED_DUPLICATE_TERMS = ["exit"]`.
- [ ] **Step 2:** `npx vitest run src/content src/vocab/items.test.ts`. Expected: FAIL (`phrasalParts` no existe, las reglas no existen).
- [ ] **Step 3: Implementar.**
  - Las reglas van en el `superRefine` actual.
  - `phrasalParts` toma el verbo como primera palabra; las partículas son las palabras siguientes que están en `PARTICLES`, y se ignoran las de `SLOTS`.
  - En `validate.ts`, `duplicateTerms` pasa a clave `term.toLowerCase()` en todo el banco, salvo `ALLOWED_DUPLICATE_TERMS`, exportado desde `validate.ts`.
  - Añadir las tres categorías nuevas a la lista de `public/sw.js`. El test `swShell` exige que coincida.
- [ ] **Step 4:** `npx vitest run`, `npx tsc --noEmit`, `npm run validate:content`. Expected: todo en verde. Las 509 entradas siguen siendo válidas porque `topics` aún es opcional.
  - Si alguno de los 94 phrasal verbs falla la regla de partícula, ampliar `PARTICLES` solo con partículas reales y anotarlo en el ledger como `Ruling:`.
- [ ] **Step 5: Commit.** `feat(vocab): topics, three new categories and phrasal parts in the schema`.

### Task 2: Etiquetar las 509 entradas con temas y hacerlos obligatorios

**Files:**
- Modify: los 10 archivos `content/vocab/*.json` y `src/content/schema/vocab.ts`.
- Script: `scratchpad/tag-topics.mjs`. Lee un TSV `id<TAB>topic1,topic2` y escribe `topics` en cada entrada, conservando el orden y el formato JSON (2 espacios).
- Test: `src/content/vocabBank.test.ts`.

- [ ] **Step 1: Write the failing test.**
  - `"every entry has 1-3 topics and legal entries include law"`.
  - `"every topic has at least 15 entries"`. Este suelo provisional sube a 40 en la Task 13.
  - Cambiar `topics` a obligatorio en el esquema (`z.array(z.enum(TOPICS)).min(1).max(3)`).
- [ ] **Step 2:** `npx vitest run src/content`. Expected: FAIL, con 509 entradas sin `topics`.
- [ ] **Step 3: Etiquetar a mano, con criterio de uso real.**
  - Las entradas `legal` llevan `law` y, si procede, `money` o `work-business`.
  - Escribir el TSV por categoría y aplicarlo con el script.
- [ ] **Step 4:** `npm run validate:content` → «Contenido válido.» y `npx vitest run` en verde.
- [ ] **Step 5: Commit.** `content(vocab): tag the 509 entries with topics`.

### Task 3: Tipos de pregunta `particle` y `form`, y `applicableModes`

**Files:**
- Modify:
  - `src/vocab/questions.ts`;
  - `src/vocab/ReviewSession.tsx`: mover `Step`, `MODE_TITLE`, `QuestionView`, `MatchPairs` y `Reveal` a `src/vocab/QuestionView.tsx` sin cambiar su comportamiento, y añadir el render de los modos nuevos.
- Create: `src/vocab/QuestionView.tsx`.
- Test: `src/vocab/questions.test.ts`, `src/vocab/ReviewSession.test.tsx`.

**Interfaces — Produces:**
- `Mode` gana `"particle" | "form"`.
- `Question` gana:
  - `{ mode: "particle"; masked: string; options: string[]; answer: number }`;
  - `{ mode: "form"; masked: string; accepted: string[] }`.
- `applicableModes(item: VocabItem): Mode[]`. Devuelve todos los modos que se pueden construir de verdad para el ítem, sea cual sea su nivel:
  - siempre: `flip-en`, `flip-es`, `choice`, `match`, `type`;
  - `gap`: si algún ejemplo se puede enmascarar;
  - `context`: si hay `misuse` y ejemplos;
  - `distinguish`: si algún `confusables` existe en el banco y hay ejemplos;
  - `particle`: si la categoría es `phrasal-verb` o `dependent-preposition` y algún ejemplo localiza la partícula;
  - `form`: si la categoría es `word-formation`, tiene `root` y algún ejemplo se puede enmascarar.
- `locateParticle(sentence: string, item: VocabItem): { masked: string; answer: string } | null`. La partícula objetivo es la última de `phrasalParts(term).particles` (phrasal) o la última palabra del término (dependent-preposition). Se busca como palabra completa dentro del tramo que encuentra `termRegex(term)`, y se reemplaza esa aparición por `BLANK`.
- `MODE_TITLE` añade:
  - `particle: "Choose the missing particle"`;
  - `form: "Complete with the right form of the word in capitals"`.

- [ ] **Step 1: Write the failing tests** en `questions.test.ts`:
  - `locateParticle("Please get on with it.", pv("get on with"))` → `masked === "Please get on _____ it."`, `answer === "with"`.
  - `locateParticle("He relies heavily on her.", dp("rely on"))` → `answer === "on"`.
  - Una frase donde `termRegex` encuentra el término pero la partícula no aparece dentro del tramo → `null`, y `applicableModes` no incluye `particle`.
  - `buildQuestion(item, "particle", pool, rng)` da 4 opciones únicas, una de ellas la correcta en `answer`. Las distractoras salen de `PARTICLES` (phrasal) o de `PREPOSITIONS` (dependent-preposition).
  - `buildQuestion(wf("indecisive", root "decide"), "form", …)` → `masked` contiene `"_____ (DECIDE)"` y `accepted` incluye la forma de la frase.
  - Si `examples[0]` no sirve y `examples[1]` sí, `gap`, `particle` y `form` usan `examples[1]`.
  - `modesFor("recall", pv)` incluye `particle`; para `word-formation`, `modesFor("recall", wf)` es `["type","form"]` (sin `gap`); para un ítem cuyo ejemplo no se enmascara, `modesFor("recall", x)` es `["type"]`.

  En `ReviewSession.test.tsx`: una pregunta `particle` se responde pulsando la opción correcta y muestra la revelación como `choice`.
- [ ] **Step 2:** `npx vitest run src/vocab`. Expected: FAIL.
- [ ] **Step 3: Implementar.**
  - `modesAt("recall")` = (`["type","gap","particle"]`, o `["type","form"]` si es `word-formation`) ∩ `applicableModes(item)`. Las demás ramas también se intersecan con `applicableModes`.
  - En `QuestionView`, `particle` se pinta como `choice` (frase con hueco más 4 botones) y `form` como `gap`.
- [ ] **Step 4:** `npx vitest run`, `npx tsc --noEmit`. Expected: verde.
- [ ] **Step 5: Commit.** `feat(vocab): particle and word-formation questions, applicable modes`.

### Task 4: Lógica de práctica (`practice.ts`)

**Files:**
- Create: `src/vocab/practice.ts`.
- Test: `src/vocab/practice.test.ts`.

**Interfaces — Produces:**
```ts
export type DeckFilter = "any" | "in" | "out";
export type PracticeFilters = {
  categories: VocabCategory[]; topics: Topic[]; levels: ("B2" | "C1" | "C2")[];
  verb: string | null; particle: string | null; area: LegalArea | null;
  deck: DeckFilter; search: string; includeOwn: boolean;
  count: 10 | 20 | 30 | 50; modes: Mode[];
};
export const DEFAULT_FILTERS: PracticeFilters; // todo vacío/null, deck "any", includeOwn false, count 10, modes = todos los Mode
export function sanitizeFilters(raw: unknown): PracticeFilters;
export function matchPractice(items: VocabItem[], deckIds: Set<string>, f: PracticeFilters): VocabItem[];
export function practiceFacets(items: VocabItem[], deckIds: Set<string>, f: PracticeFilters):
  { verbs: [string, number][]; particles: [string, number][] };
export type PracticeStep = { item: VocabItem; question: Question };
export function buildPractice(matched: VocabItem[], f: PracticeFilters, pool: VocabItem[], rng: () => number):
  { steps: PracticeStep[]; skipped: number };
```
Reglas (spec §7.1, §7.2 y §10.4):
- Un array vacío en un filtro significa «todos».
- `search` busca en `term` y `translation`, sin distinguir mayúsculas.
- `verb` y `particle` solo aplican a `phrasal-verb` (con `phrasalParts`).
- `area` aplica a `legalArea`.
- `deck: "in"` = ids activos del mazo; `"out"` = los que no lo están. `deckIds` solo contiene cartas no retiradas.
- Los ítems con `source !== "bank"` solo entran si `includeOwn`, y entonces solo se filtran por categoría, búsqueda y mazo. Cualquier `topics`, `levels`, `verb`, `particle` o `area` no vacío los excluye.
- `practiceFacets` cuenta sobre `matchPractice` con `verb` y `particle` a `null`, solo en phrasal verbs, ordenando por recuento descendente y luego alfabéticamente.
- `buildPractice`:
  - baraja los ítems coincidentes;
  - `skipped` = cuántos no tienen ningún modo en `applicableModes ∩ f.modes`;
  - con los demás, toma hasta `f.count` sin repetir y elige al azar un modo de esa intersección para cada uno.
- `sanitizeFilters`:
  - fusiona sobre `DEFAULT_FILTERS`;
  - descarta los valores que no están en las listas conocidas y los tipos incorrectos;
  - si `count` no está en `[10,20,30,50]`, usa 10;
  - si `modes` queda vacío, usa todos.

- [ ] **Step 1: Write the failing tests** (uno por regla):
  - `"empty filter arrays mean all"`;
  - `"verb filter keeps only phrasal verbs with that verb"`;
  - `"own words are excluded by a topic filter even with includeOwn"`;
  - `"deck out excludes active cards but keeps removed ones"`;
  - `"facets count verbs ignoring the current verb"`;
  - `"buildPractice never repeats an item and caps at count"`;
  - `"buildPractice skips items with no fitting mode"` (solo `form` sobre phrasal verbs → `steps.length === 0`, `skipped === matched.length`);
  - `"sanitizeFilters drops unknown categories and falls back to defaults"`.
- [ ] **Step 2:** `npx vitest run src/vocab/practice.test.ts`. Expected: FAIL (el módulo no existe).
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npx vitest run`. Expected: verde.
- [ ] **Step 5: Commit.** `feat(vocab): practice filtering and session building`.

### Task 5: Preferencias guardadas en la cuenta

**Files:**
- Modify:
  - `src/progress/db.ts` (v5: `prefs: "&key"`);
  - `src/vocab/sync.ts`;
  - `src/server/syncSchema.ts`;
  - `src/app/api/sync/vocab/route.ts`;
  - `scripts/migrate.ts`.
- Create: `src/vocab/prefs.ts`.
- Test: `src/vocab/prefs.test.ts`, `src/vocab/sync.test.ts`, `src/server/syncSchema.test.ts`.

**Interfaces — Produces:**
- `type PrefRow = { key: string; value: unknown; updatedAt: number }`.
- `getPref<T>(key: string): Promise<T | undefined>`.
- `setPref(key: string, value: unknown, now = Date.now()): Promise<void>`. Emite `VOCAB_CHANGED`.
- Constante `PRACTICE_FILTERS_KEY = "practiceFilters"`.
- `VocabPayload` y `VocabRemote` ganan `prefs?: PrefRow[]`.
- Esquema de servidor: `prefs: z.array(z.object({ key: z.string().regex(/^[a-zA-Z-]{1,40}$/), value: z.unknown(), updatedAt: ms })).max(20).optional()`, con `refine` para que `JSON.stringify(value).length <= 4000`.
- Tabla:
  ```sql
  user_pref (user_id text references "user"(id) on delete cascade, key text, data jsonb not null, updated_at bigint not null, primary key (user_id, key))
  ```
  `data` guarda la fila entera, igual que `vocab_card`.

- [ ] **Step 1: Write the failing tests.**
  - `prefs.test.ts`:
    - `"setPref then getPref returns the value"`;
    - `"a database created at v4 opens at v5 with its cards intact"` (mismo patrón que la prueba de migración v3→v4 de `deck.test.ts`).
  - `sync.test.ts` (extender `fakeServer` con prefs, ganando el `updatedAt` más reciente):
    - `"a newer remote pref replaces the local one"`;
    - `"a newer local pref is sent and kept"`;
    - `"a remote without prefs leaves local prefs alone"`.
  - `syncSchema.test.ts`:
    - un body sin `prefs` es válido;
    - un pref con `value` de 5.000 caracteres es inválido.
- [ ] **Step 2:** `npx vitest run src/vocab src/server`. Expected: FAIL.
- [ ] **Step 3: Implementar.**
  - Cliente: `syncVocab` envía las prefs válidas (filtradas con `vocabRowSchemas.prefs`) y fusiona las remotas por `updatedAt`, dentro de la misma transacción.
  - Ruta: upsert `where excluded.updated_at > user_pref.updated_at`, y devuelve `prefs`.
  - `migrate.ts`: `create table if not exists user_pref …`.
- [ ] **Step 4:** `npx vitest run`, `npx tsc --noEmit`. Expected: verde. Después, `npm run db:migrate`, que lee `.env.local` y nunca imprime secretos. Expected: termina sin error.
- [ ] **Step 5: Commit.** `feat(vocab): preferences synced with the account`.

### Task 6: Página de práctica y enlaces

**Files:**
- Create:
  - `src/app/vocab/practice/page.tsx`;
  - `src/vocab/PracticeFromParams.tsx` (lee la URL dentro de Suspense);
  - `src/vocab/PracticeFilters.tsx`;
  - `src/vocab/PracticeSession.tsx`.
- Modify:
  - `src/vocab/practice.ts` (`parsePracticeParams`, `practiceHref`);
  - `src/vocab/VocabHome.tsx`, `src/vocab/CategoryView.tsx`, `src/vocab/EntryCard.tsx`;
  - `public/sw.js` (añadir `"/vocab/practice"`, `VERSION = "v10"`);
  - `src/vocab/vocab.module.css`.
- Test:
  - `src/vocab/practice.test.ts`;
  - `src/vocab/PracticeSession.test.tsx`;
  - `e2e/vocab.spec.ts`;
  - `e2e/pwa.spec.ts` (añadir `["/vocab/practice","Practice"]` a la lista de páginas sin conexión).

**Interfaces:**
- Consumes: Tasks 3, 4 y 5.
- Produces:
  - `parsePracticeParams(p: URLSearchParams): Partial<PracticeFilters>`. Lee `category`, `topic` y `level` (separados por comas) y `verb`, `particle` y `area`, descartando lo desconocido.
  - `practiceHref(f: Partial<PracticeFilters>): string`, que produce `/vocab/practice?...`.

**Comportamiento (spec §7):**
- **Filtros iniciales:** `sanitizeFilters({ ...guardados, ...parsePracticeParams(url) })`.
- **Controles:**
  - Category, Topic y Level: botones conmutables con `aria-pressed`;
  - Verb y Particle: `<select>`, visibles solo si la selección incluye phrasal verbs, con opciones `"get (12)"` sacadas de `practiceFacets`;
  - Legal area: visible solo con `legal` seleccionado;
  - Deck: radios `Any` / `In my deck` / `Not in my deck yet`;
  - Search: campo de texto;
  - Include my own words: casilla;
  - Questions: `10 / 20 / 30 / All (max 50)`;
  - Exercise types: casillas agrupadas como en la spec §7.2;
  - «Reset filters».
- **Conteo en vivo** con `data-testid="match-count"`: `"N entries match"`.
- **Con 0 coincidencias:** Start desactivado y el texto `"No entries match. Try clearing <Label of the last changed filter>."`.
- **Si `buildPractice` da 0 pasos:** Start desactivado y `"No exercise of the chosen types fits these entries."`.
- **Al pulsar Start:** `setPref(PRACTICE_FILTERS_KEY, filters)` y comienza la sesión.
- **Sesión:**
  - usa `QuestionView`;
  - en `flip-*`, tras revelar, los botones `"Got it"` y `"Missed it"` fijan si la respuesta fue correcta;
  - tras cada respuesta, el botón `"Next"`;
  - no llama a `recordReview`.
- **Resumen:**
  - `"N correct of M"`;
  - si `skipped > 0`, `"K skipped: no exercise of the chosen types fits them"`;
  - las falladas, cada una con término, traducción y `"Add"` / `"In your deck ✓"` (vía `addToDeck(id, source === "bank" ? "bank" : "mine")`);
  - `"Add all missed to my deck"`, `"Practise missed again"` (nueva sesión solo con las falladas) y `"New session"`.
- **Enlaces de entrada:**
  - Vocab home: tarjeta `"Practice"` y un bloque `"Browse by topic"` con un enlace por tema (`practiceHref({ topics: [t] })`);
  - página de categoría: `"Practise this category"`;
  - cada área en Legal English: `"Practise this area"`;
  - ficha de un phrasal verb del banco: `"Practise all with <verb>"`.

- [ ] **Step 1: Write the failing tests.**
  - `practice.test.ts`:
    - `"parsePracticeParams ignores unknown values"` (`?category=nope,idiom&verb=get&level=X1` → `{ categories: ["idiom"], verb: "get" }`, sin `levels`);
    - `"practiceHref round-trips through parsePracticeParams"`.
  - `PracticeSession.test.tsx`, con `rng` fijo y el banco real:
    - `"zero matches disables Start and names the last filter"`;
    - `"a session never writes reviews"` (tras responder, `db.vocabReviews.count() === 0` y `db.vocabCards.count() === 0`);
    - `"Add all missed to my deck adds only the missed items"`;
    - `"Start saves the filters as a preference"`.
  - `e2e/vocab.spec.ts`: abrir `/vocab/practice?category=phrasal-verb&verb=get`, ver `match-count` > 0, Start, responder hasta el resumen y pulsar `"Add all missed to my deck"`. Recargar `/vocab/practice` y comprobar que el verbo `get` sigue seleccionado.
- [ ] **Step 2:** `npx vitest run src/vocab`. Expected: FAIL.
- [ ] **Step 3:** Implementar. Después, `npx next typegen`.
- [ ] **Step 4:** `npx vitest run`, `npx tsc --noEmit`, `npx eslint .` (solo 2 errores antiguos) y `npx playwright test`. Expected: verde.
- [ ] **Step 5: Commit.** `feat(vocab): customisable practice page`.

### Tasks 7–12: Tandas de contenido

**Mismo patrón en cada tanda:**
1. Escribir las entradas en `scratchpad/<cat>.txt` y convertirlas con `scratchpad/vb.mjs` (amplíalo para `topics`, `root` y `family`) o directamente en JSON. Ids: `v-<prefijo>-<term-en-kebab>`.
2. Pasar la **lista de comprobación**, entrada por entrada:
   - la traducción es la equivalencia habitual en España;
   - el ejemplo suena natural y no es de libro;
   - `misuse.why` explica el error real que cometería un hispanohablante;
   - el nivel es realista;
   - 1–3 temas;
   - no repite ningún término del banco (el validador lo comprueba).
3. Crear el archivo JSON nuevo y añadir su `import` a `src/content/vocabData.ts`.
4. **Test primero:** subir en `vocabBank.test.ts` el suelo de la categoría y ver que falla. Después, añadir el contenido y ver que pasa.
5. `npm run validate:content` → «Contenido válido.» y `npx vitest run` en verde.
6. Commit: `content(vocab): <categoría> batch`.

| Task | Categoría | Archivo nuevo | Prefijo de id | Objetivo total | Suelo del test |
|---|---|---|---|---|---|
| 7 | phrasal-verb | `phrasal-verbs-2.json` | `v-pv-` | ~300 | ≥ 180 |
| 8 | collocation | `collocations-2.json` | `v-col-` | ~250 | ≥ 150 |
| 9 | false-friend + idiom | `false-friends-2.json`, `idioms-2.json` | `v-ff-`, `v-id-` | ~150 + ~150 | ≥ 90 y ≥ 90 |
| 10 | confusable | `confusables.json` | `v-cf-` | ~100 | ≥ 60 |
| 11 | dependent-preposition | `dependent-prepositions.json` | `v-dp-` | ~150 | ≥ 90 |
| 12 | word-formation | `word-formation.json` | `v-wf-` | ~150 | ≥ 90 |

**Notas por tanda:**
- **Task 7:** priorizar los verbos base de la spec §6.2. Test adicional: `"the 18 core verbs have at least 6 phrasal verbs each"`, con la lista exacta de la spec (`get put take come go bring set turn carry break look make give run hold keep fall pull`).
- **Task 9:** los falsos amigos explican en `notes` por qué engañan a un hispanohablante.
- **Task 10:** cada entrada tiene `confusables` apuntando a otra entrada del banco. El test existente `"every confusable points to an existing entry"` lo cubre. Las parejas entran juntas.
- **Task 11:** el término termina en una preposición de `PREPOSITIONS`, cosa que ya exige el esquema. Test adicional: al menos el 90 % de las entradas tiene `particle` en `applicableModes`.
- **Task 12:** `root` obligatorio y `family` cuando aporte. Test adicional: todas tienen `form` en `applicableModes`.

### Task 13: Verificación final y despliegue

- [ ] **Step 1:** Subir en `vocabBank.test.ts`:
  - el suelo de temas a `"every topic has at least 40 entries"`;
  - el total a `"has at least 1300 entries"`;
  - `"leans towards C1-C2 (at least 75%)"`.

  Si falla, completar con entradas (con la lista de comprobación) en las categorías más cortas del tema afectado, no bajar el suelo.
- [ ] **Step 2:** `npm run validate:content`, `npx vitest run`, `npx tsc --noEmit`, `npx eslint .` (solo los 2 antiguos), `npx playwright test`. Expected: todo en verde.
- [ ] **Step 3: Revisión en el navegador local** (servidor `ingles`, puerto 3200):
  - una sesión de práctica con cada tipo de pregunta nuevo;
  - filtros por tema, verbo y partícula;
  - «Add missed»;
  - los enlaces de entrada;
  - que no quede texto en español fuera de las traducciones.
- [ ] **Step 4:** Confirmar que `user_pref` existe en Neon (Task 5). Después, `git pull --rebase origin main; git push` y comprobar en producción:
  - `/vocab/practice` devuelve 200;
  - `sw.js` está en `v10`;
  - `/api/sync/vocab` responde 401 sin sesión.
