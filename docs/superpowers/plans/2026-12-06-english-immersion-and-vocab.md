# Inmersión en inglés + Vocab — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Poner toda la app en inglés (interfaz y explicaciones) y construir la sección Vocab con repaso espaciado FSRS, sincronizada con la cuenta, con un primer banco de ~500 entradas.

**Architecture:**
- Los textos se reescriben en el sitio, sin capa de i18n.
- Vocab:
  - banco en `content/vocab/*.json`, validado con Zod;
  - estado de cada palabra (tarjeta FSRS, nivel, origen) en Dexie;
  - sincronización con Neon por la misma vía que los intentos (subir lo local y bajar lo que falte);
  - las preguntas de repaso se generan con funciones puras a partir de la entrada y del nivel.

**Tech Stack:** Next.js 16.5 App Router, React 19, TypeScript, Zod 4, Dexie 4, `ts-fsrs` 6 (nueva, MIT), Vitest + fake-indexeddb, Playwright, pg (Neon).

**Spec:** `docs/superpowers/specs/2026-12-06-english-immersion-and-vocab-design.md` (amplía `docs/2026-12-05-app-ingles-design.md`).

## Global Constraints

- Toda la interfaz y el contenido en inglés. En español quedan solo:
  - `translation` (expresiones de historias, entradas de vocab y palabras propias);
  - `spanishLaw` (entradas jurídicas).
- Coste cero: sin APIs de pago. Única dependencia nueva: `ts-fsrs`.
- Los ids de contenido existentes no cambian: el progreso guardado debe seguir valiendo.
- Fechas en `en-GB`; `<html lang="en">`.
- Rutas nuevas `/read`, `/exam`, `/notes`, `/account`. Las antiguas redirigen con 308.
- Navegación: Today · Read · Vocab · Legal English · Exam · Notes.
- Estilo visual aprobado (#FAF8F5, serifa, #2F5D50, #B5552E, #2C4A73), patrones iOS. Ordenador primero.
- FSRS:
  - una tarjeta por palabra, parámetros por defecto y retención 0.9;
  - calificaciones Again / Hard / Good / Easy;
  - en los modos objetivos se propone: fallo → Again, acierto → Good.
- Niveles:
  - Recognise → Recall tras 2 aciertos seguidos, cada uno ≥ 3 días reales después del repaso anterior;
  - Recall → Use tras 2 más con ≥ 10 días;
  - un fallo baja un nivel;
  - forzar un nivel vale solo para esa sesión.
- Máximo 20 palabras por sesión.
- Nivel máximo según el tipo de entrada:
  - banco: Use;
  - expresión de historia: Recall;
  - palabra propia con ejemplo: Recall;
  - palabra propia sin ejemplo: Recognise.
- Comentarios del código: pueden seguir en español (no se ven en la app).

## Review Focus

1. **Datos guardados antes del cambio.**
   - Con intentos, simulacros y lecturas ya guardados, abrir la app tras actualizar no pierde nada.
   - La versión nueva de Dexie solo añade tablas.
   - Lo cubre el test de la Task 5: abrir una base v3 con datos y comprobar que siguen ahí.
2. **Enlaces y caché antiguos.**
   - Una URL antigua (`/leer/s-the-hedge`, `/examen/reading/r-mc-5`) redirige a la nueva.
   - El service worker v8 no sirve páginas en español cacheadas.
   - Lo cubre el e2e de la Task 2.
3. **Variación morfológica en el modo «completar hueco».**
   - El ejemplo puede contener «put it off» o «warranties».
   - El hueco tapa la forma que aparece en la frase y acepta como respuesta esa forma.
   - Lo cubre el test de la Task 7: `maskTerm`.
4. **Banco sin suficientes distractores.**
   - Una categoría con menos de 4 entradas en el mazo (p. ej. dos palabras propias) no rompe opción múltiple ni emparejar: toma distractores del banco de la misma categoría y, si faltan, de otras.
   - Lo cubre el test de la Task 7.
5. **Sincronización con conflictos.**
   - Si la misma palabra se repasa en dos dispositivos, gana el estado con `lastReview` más reciente y no se duplican los registros.
   - Una palabra borrada del mazo en un dispositivo no reaparece al sincronizar: el borrado se guarda como `removedAt`.
   - Lo cubre el test de la Task 9.

---

## Parte 1 — Inmersión en inglés

### Task 1: Detector de español

**Files:**
- Create: `src/content/language.ts`
- Test: `src/content/language.test.ts`

**Interfaces:**
- Produces: `looksSpanish(text: string): boolean`. Devuelve true si:
  - hay `¿`, `¡`, `ñ` o una vocal con tilde (á é í ó ú), o
  - hay ≥ 2 de estas palabras sueltas: `que, el, los, las, por, para, una, del, con, es, se, no es, pero, también`, sin distinguir mayúsculas y como palabra completa.

- [ ] **Step 1:** Escribir el test:
  - `looksSpanish("«Pick up» = aprender")` es true;
  - `looksSpanish("Para hacerlo, se usa el gerundio")` es true;
  - `looksSpanish("“Pick up a language” means learning it naturally.")` es false;
  - `looksSpanish("The café in the lobby")` es true (tilde).

  Aceptado: los textos en inglés con «café» o nombres como «Rosalía» se reescriben sin tilde o se excluyen campo a campo en la Task 3. Las historias están excluidas, porque solo se comprueban `theme`, `summary`, `reflection` y las explicaciones.
- [ ] **Step 2:** `npx vitest run src/content/language.test.ts` debe fallar porque falta el módulo.
- [ ] **Step 3:** Implementar `looksSpanish`.
- [ ] **Step 4:** Volver a ejecutar el test; debe pasar.
- [ ] **Step 5:** Commit: `feat: detector de texto en español`.

### Task 2: Interfaz, rutas y service worker en inglés

**Files:**
- Modify:
  - todos los `.tsx`/`.ts` de `src/app`, `src/components`, `src/home`, `src/exam`, `src/stories`, `src/account`;
  - `src/app/layout.tsx` (`lang="en"`, metadata);
  - `src/app/manifest.ts`;
  - `next.config.ts` (`redirects`);
  - `public/sw.js`.
- Move:
  - `src/app/leer` → `src/app/read`;
  - `src/app/examen` → `src/app/exam`;
  - `src/app/notas` → `src/app/notes`;
  - `src/app/cuenta` → `src/app/account`.
- Tests:
  - actualizar los `*.test.tsx` y `e2e/*.spec.ts` existentes a los textos y rutas nuevos;
  - Create: `e2e/redirects.spec.ts`.

**Interfaces:**
- Produces:
  - rutas `/read`, `/read/[id]`, `/exam`, `/exam/reading/[type]`, `/exam/listening/[type]`, `/exam/simulacro/reading` → renombrar a `/exam/mock/reading` y `/exam/mock/listening`;
  - `/notes`, `/account`;
  - `href` de las historias: `/read/${id}`.

- [ ] **Step 1: Test que falla.** `e2e/redirects.spec.ts`:
  - `page.goto("/leer/s-the-hedge")` acaba en `/read/s-the-hedge`;
  - `/examen/simulacro/reading` acaba en `/exam/mock/reading`;
  - `/cuenta` acaba en `/account`.

  Actualizar además:
  - `e2e/desktop.spec.ts`: la navegación tiene los enlaces «Today», «Read», «Vocab», «Legal English», «Exam» y «Notes»;
  - `AppNav.test.tsx`: los mismos nombres.
- [ ] **Step 2:** `npx vitest run src/components` y `npx playwright test e2e/redirects.spec.ts e2e/desktop.spec.ts` deben fallar.
- [ ] **Step 3: Cambios.**
  - Mover las carpetas.
  - Añadir `redirects()` en `next.config.ts` con `permanent: true` para `/leer/:path*`, `/examen/simulacro/:path*` (→ `/exam/mock/:path*`), `/examen/:path*`, `/notas`, `/cuenta`. Sin olvidar `/leer` y `/examen` sin subruta.
  - Traducir cada texto visible y cada `aria-label`. Copy fijado:
    - saludo «Good morning / Good afternoon / Good evening»;
    - «Story of the day · N min»;
    - «Mark as read» / «Read ✓»;
    - «Check answers»;
    - «Close»;
    - «Key expressions» y «See card: X»;
    - «Something to think about»;
    - «Start mock exam»;
    - «Task N of M»;
    - «Next»;
    - «Coming soon»;
    - «Practise exam»;
    - «N of 3 correct».
  - Fechas con `en-GB`.
  - `sw.js`: `VERSION = "v8"` y rutas nuevas en `SHELL`.
- [ ] **Step 4: Comprobar.**
  - `grep -rnP "[áéíóúñ¿¡]" src --include=*.tsx | grep -v "^\s*//\|/\*\|\* "` solo devuelve comentarios.
  - `npx vitest run` y `npx playwright test` pasan.
- [ ] **Step 5:** Commit: `feat: interfaz y rutas en inglés`.

### Task 3: Contenido en inglés

**Files:**
- Modify:
  - `content/reading/*.json`, `content/listening/*.json` (`explanation`, `explanations`, `gaps[].explanation`, `questions[].explanation`, `prompts[].explanation`);
  - `content/stories/*.json` (`theme`, `summary`, `reflection`, `questions[].explanation`);
  - `src/content/schema/reading.ts` (`READING_TYPES[].nombre/descripcion/consejo` → renombrar a `name/description/tip` y traducir);
  - lo equivalente en `src/content/schema/listening.ts`;
  - los usos en `src/exam/TypeInfo.tsx` y en el resto.
- Test: Create `src/content/contentLanguage.test.ts`.

**Interfaces:**
- Consumes: `looksSpanish` (Task 1).
- Produces: `READING_TYPES[i]` y `LISTENING_TYPES[i]` con `{ id, name, description, tip }`.

- [ ] **Step 1: Test que falla.** `contentLanguage.test.ts` recorre:
  - todos los ítems de Reading y Listening;
  - las 30 historias;
  - `READING_TYPES` y `LISTENING_TYPES`.

  Para cada campo de la lista de arriba comprueba `expect(looksSpanish(v), \`${id} ${campo}\`).toBe(false)`. No comprueba `translation` ni `spanishLaw`.
- [ ] **Step 2:** `npx vitest run src/content/contentLanguage.test.ts` falla con cientos de casos.
- [ ] **Step 3: Reescribir por ficheros**, en lotes de un tipo cada vez, con un script en el scratchpad que sustituye campo por id.
  - Estilo: frases cortas B2-C1; por qué la correcta lo es y por qué falla el distractor más tentador; citas con “…”.
  - Las expresiones en español entre comillas («by all means» = «por supuesto») pasan a «“By all means” means “of course”».
- [ ] **Step 4:** El test pasa; también `npm run validate:content` y `npx vitest run`.
- [ ] **Step 5:** Commit por lotes: `content: explicaciones en inglés (<tipo>)`.

## Parte 2 — Vocab

### Task 4: Esquema del banco de vocabulario y primer lote

**Files:**
- Create:
  - `src/content/schema/vocab.ts`;
  - `content/vocab/legal-ma.json`, `legal-contracts.json`, `legal-corporate.json`, `legal-other.json`, `phrasal-verbs.json`, `false-friends.json`, `collocations.json`, `idioms.json`, `linking-formal.json`, `general.json`.
- Modify:
  - `src/content/load.ts` (`getVocab()`, `getVocabEntry(id)`);
  - `src/content/validate.ts` (`validateVocab`);
  - `scripts/validate-content.ts` (sección VOCAB).
- Tests:
  - `src/content/schema/vocab.test.ts`;
  - `src/content/vocabBank.test.ts`.

**Interfaces:**
- Produces (en `vocab.ts`):
  - `VOCAB_CATEGORIES = ["legal","phrasal-verb","false-friend","collocation","idiom","linking-formal","general-c1"] as const`;
  - `LEGAL_AREAS = ["ma","contracts","corporate","finance","litigation-arbitration","insolvency","general"] as const`;
  - `vocabEntrySchema`, con los campos:
    - `id` (regex `^v-[a-z0-9-]+$`), `term`, `category`, `level` (B2|C1|C2);
    - `translation`, `definition`, `examples` (string[] 1-2);
    - `notes?`, `legalArea?`, `spanishLaw?`, `confusables?: string[]`;
    - `misuse: {sentence, why}`.
  - `superRefine` exige que:
    - cada ejemplo contenga el término según `termRegex`;
    - `misuse.sentence` también lo contenga;
    - `legal` tenga `legalArea` y `spanishLaw`.
  - `termRegex(term: string): RegExp`:
    - cada palabra del término con sufijo opcional `\w*`;
    - entre palabras, hasta 2 palabras intercaladas (`(?:\s+\w+){0,2}\s+`), para «put it off»;
    - sin distinguir mayúsculas; límites de palabra por letras.
  - `type VocabEntry`.
- Produces (en `load.ts`): `getVocab(): VocabEntry[]`, `getVocabEntry(id): VocabEntry | undefined`.

- [ ] **Step 1: Tests que fallan.**
  - `vocab.test.ts`:
    - `termRegex("put off")` casa con «They put it off» y con «putting off»;
    - `termRegex("warranty")` casa con «warranties»;
    - `termRegex("in lieu of")` no casa con «in the place of».
    - Una entrada `legal` sin `spanishLaw` es rechazada.
    - Un ejemplo sin el término es rechazado.
  - `vocabBank.test.ts`:
    - ≥ 480 entradas, ids únicos y términos únicos dentro de una categoría;
    - `legal` ≥ 190, de las cuales `ma` + `contracts` + `corporate` ≥ 130;
    - `phrasal-verb` ≥ 85, `false-friend` ≥ 55, `collocation` ≥ 45, `idiom` ≥ 35, `linking-formal` ≥ 25, `general-c1` ≥ 25;
    - C1 + C2 ≥ 60 %;
    - todos los `confusables` apuntan a ids existentes.
- [ ] **Step 2:** `npx vitest run src/content/schema/vocab.test.ts src/content/vocabBank.test.ts` falla.
- [ ] **Step 3:** Esquema, carga y validación. Después, escribir el contenido por ficheros, revisando cada entrada jurídica:
  - términos de derecho inglés, con variante US en `notes` cuando difiere;
  - `spanishLaw` en español, con «No exact equivalent» explicado cuando no lo hay.
- [ ] **Step 4:** Los tests pasan y `npm run validate:content` muestra la sección VOCAB sin errores.
- [ ] **Step 5:** Commit por fichero: `content(vocab): <fichero>`.

### Task 5: Mazo, FSRS y niveles (Dexie)

**Files:**
- Create:
  - `src/vocab/srs.ts`, `src/vocab/deck.ts`;
  - tests `src/vocab/srs.test.ts`, `src/vocab/deck.test.ts`.
- Modify:
  - `src/progress/db.ts` (versión 4 con tablas nuevas);
  - `package.json` (`npm install ts-fsrs@^6`).

**Interfaces:**
- Produces (en `srs.ts`):
  - `type Level = "recognise" | "recall" | "use"`;
  - `type Rating = "again" | "hard" | "good" | "easy"`;
  - `type CardState`: `{ due: number; stability: number; difficulty: number; elapsedDays: number; scheduledDays: number; reps: number; lapses: number; state: 0|1|2|3; lastReview: number | null }`. Es la tarjeta FSRS serializada, con fechas en ms.
  - `newCardState(now: number): CardState`;
  - `schedule(card: CardState, rating: Rating, now: number): CardState`, con `ts-fsrs` (`fsrs({ request_retention: 0.9 })`);
  - `type LevelProgress = { level: Level; streak: number; lastCorrectAt: number | null }`;
  - `nextLevel(p: LevelProgress, correct: boolean, now: number, max: Level): LevelProgress`:
    - acierto: la racha cuenta solo si `lastCorrectAt` es null o han pasado ≥ 3 días (≥ 10 días si el nivel es recall); con racha 2 sube de nivel (sin pasar de `max`) y la racha vuelve a 0;
    - fallo: baja un nivel (mínimo recognise) y la racha vuelve a 0.
- Produces (en `deck.ts` y Dexie):
  - tabla `vocabCards` (`&itemId, due, removedAt`) con filas `DeckCard = { itemId: string; origin: string /* "bank" | "story:<id>" | "mine" */; addedAt: number; removedAt: number | null; card: CardState; progress: LevelProgress; updatedAt: number }`;
  - tabla `vocabReviews` (`&uid, itemId, at`) con filas `{ uid, itemId, at, rating: Rating, mode: string, correct: boolean }`;
  - tabla `vocabCustom` (`&id`) con filas `CustomWord = { id: string; term; translation; definition?; category?; example?; notes?; updatedAt: number; deletedAt: number | null }`;
  - tabla `contentReports` (`&uid`) con filas `{ uid, itemId, comment: string, at }`;
  - `addToDeck(itemId: string, origin: string, now?): Promise<void>`: si ya existe y está borrada, la reactiva sin perder el estado; si existe y está activa, no hace nada;
  - `removeFromDeck(itemId, now?)`;
  - `getDeck(): Promise<DeckCard[]>` (solo activas);
  - `getDue(now: number, filter?: (itemId: string) => boolean, limit = 20): Promise<DeckCard[]>`, ordenadas por `due`;
  - `countDue(now): Promise<number>`;
  - `recordReview(itemId, rating, mode, correct, max: Level, now): Promise<DeckCard>` actualiza la tarjeta, el nivel y el registro, y emite el evento `VOCAB_CHANGED = "english:vocab-changed"`;
  - `reportError(itemId, comment, now)`.

- [ ] **Step 1: Tests que fallan.**
  - `srs.test.ts`:
    - una tarjeta nueva con `good` queda con `due > now` y `reps === 1`;
    - con `again`, `due` es menor que con `good`;
    - `nextLevel`:
      - dos aciertos con 4 días de separación pasan de recognise a recall;
      - dos aciertos el mismo día no suben;
      - recall → use necesita ≥ 10 días;
      - un fallo en use baja a recall;
      - nunca supera `max`.
  - `deck.test.ts` (fake-indexeddb):
    - `addToDeck` es idempotente;
    - `removeFromDeck` + `addToDeck` conserva `reps`;
    - `getDue` respeta `limit` y el filtro;
    - **Review Focus 1:** se crea a mano una base `english` v3 con un intento y un simulacro; al abrir `EnglishDB` (v4) los dos siguen ahí.
- [ ] **Step 2:** `npx vitest run src/vocab` falla.
- [ ] **Step 3:** Instalar `ts-fsrs` e implementar.
- [ ] **Step 4:** Los tests pasan.
- [ ] **Step 5:** Commit: `feat(vocab): mazo con FSRS y niveles`.

### Task 6: Entradas unificadas (banco, historias y propias)

**Files:**
- Create: `src/vocab/items.ts`; test `src/vocab/items.test.ts`.

**Interfaces:**
- Consumes: `VocabEntry`, `getVocab` (Task 4); historias (`getStories`, `Expression` de `story.ts`); `CustomWord` (Task 5).
- Produces:
  - `type VocabItem = { id: string; term: string; category: VocabCategory; level: "B2"|"C1"|"C2"; translation: string; definition?: string; examples: string[]; notes?: string; legalArea?: LegalArea; spanishLaw?: string; misuse?: {sentence: string; why: string}; confusables?: string[]; source: "bank" | "story" | "mine"; maxLevel: Level }`;
  - `storyItemId(storyId: string, text: string): string` → `story:<storyId>:<texto en minúsculas>`;
  - `bankIdForTerm(term: string): string | undefined`: coincidencia exacta sin distinguir mayúsculas;
  - `itemFromStory(story, expression): VocabItem`:
    - categoría: phrasal verb → phrasal-verb, idiom → idiom, collocation → collocation, false friend → false-friend, legal → legal, word → general-c1;
    - ejemplos: la frase de la historia que contiene la expresión (se parte el párrafo por `. `) más el ejemplo de la ficha;
    - `maxLevel`: recall.
  - `itemFromCustom(w: CustomWord): VocabItem`: categoría por defecto general-c1, nivel C1; `maxLevel` recall si hay ejemplo y recognise si no.
  - `resolveItems(ids: string[], custom: CustomWord[]): Map<string, VocabItem>`.
  - `addStoryExpression(story, expression)`: usa `bankIdForTerm` y, si hay coincidencia, añade la entrada del banco con `origin = "story:<id>"`.

- [ ] **Step 1: Test que falla.**
  - `itemFromStory` de «put off» en una historia ficticia: categoría `phrasal-verb` y `maxLevel` recall.
  - `bankIdForTerm("Put off")` devuelve el id del banco si existe.
  - `itemFromCustom` sin ejemplo: `maxLevel` recognise.
  - `resolveItems` con un id inexistente: lo omite y no lanza error.
- [ ] **Step 2:** Ejecutar el test; debe fallar.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Ejecutar el test; debe pasar.
- [ ] **Step 5:** Commit: `feat(vocab): entradas unificadas`.

### Task 7: Generador de preguntas por modo

**Files:**
- Create: `src/vocab/questions.ts`; test `src/vocab/questions.test.ts`.

**Interfaces:**
- Consumes: `VocabItem` (Task 6), `Level` (Task 5).
- Produces:
  - `type Mode = "flip-en" | "flip-es" | "choice" | "match" | "type" | "gap" | "context" | "distinguish"`;
  - `modesFor(level: Level, item: VocabItem): Mode[]`:
    - recognise → flip-en, flip-es, choice, match;
    - recall → type, gap (gap solo si hay ejemplos);
    - use → context (si hay misuse), distinguish (si hay ≥ 1 confusable);
    - si el nivel pedido no tiene modos posibles para el ítem, se baja al nivel inferior.
  - `maskTerm(sentence: string, term: string): { masked: string; answer: string } | null`: usa `termRegex` y la respuesta es la forma tal como aparece en la frase.
  - `buildQuestion(item: VocabItem, mode: Mode, pool: VocabItem[], rng: () => number): Question`, donde `Question` es una unión con `mode`:
    - flip: `{front, back}`;
    - choice: `{prompt, options: string[4], answer}`;
    - match: `{pairs: {term, translation}[] (5)}`;
    - type: `{prompt, accepted: string[]}`;
    - gap: `{masked, accepted}`;
    - context: `{options: string[2..3], answer, why}`;
    - distinguish: `{sentence (masked), options, answer}`.
  - Distractores: del `pool` de la misma categoría; si faltan, de cualquier categoría; nunca duplicados ni la propia respuesta.
  - `isCorrectTyped(input, accepted)`: compara sin mayúsculas, ignora espacios sobrantes y la puntuación final.

- [ ] **Step 1: Test que falla.**
  - `maskTerm("They put it off until May.", "put off")` → answer `"put it off"`.
  - `maskTerm("Both warranties were breached.", "warranty")` → answer `"warranties"`.
  - **Review Focus 4:** `buildQuestion(item, "choice", poolDeTamaño2, rng)` devuelve 4 opciones distintas que incluyen la correcta (con un pool de 2 tira del banco).
  - `modesFor("use", itemSinMisuseNiConfusables)` no contiene context ni distinguish.
  - `isCorrectTyped("  Put off. ", ["put off"])` es true.
- [ ] **Step 2:** Ejecutar el test; debe fallar.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Ejecutar el test; debe pasar.
- [ ] **Step 5:** Commit: `feat(vocab): preguntas por modo`.

### Task 8: Pantallas de Vocab, Legal English, Read y Today

**Files:**
- Create:
  - `src/app/vocab/page.tsx`, `src/app/vocab/[category]/page.tsx`, `src/app/vocab/item/[id]/page.tsx`, `src/app/vocab/review/page.tsx`, `src/app/vocab/mine/page.tsx` (formulario y lista de propias), `src/app/vocab/reported/page.tsx`;
  - `src/vocab/ReviewSession.tsx`, `src/vocab/VocabHome.tsx`, `src/vocab/EntryCard.tsx`, `src/vocab/AddButton.tsx`, `src/vocab/CustomWordForm.tsx`, `src/vocab/vocab.module.css`;
  - tests `src/vocab/ReviewSession.test.tsx`, `src/vocab/CustomWordForm.test.tsx`, `e2e/vocab.spec.ts`.
- Modify:
  - `src/app/legal/page.tsx` (lista por área);
  - `src/stories/StoryReader.tsx` (botones «Add to vocabulary» en la ficha y «Add all key expressions» al final);
  - `src/app/page.tsx` (fila «Vocabulary review» con «N due today»).

**Interfaces:**
- Consumes: Tasks 4-7.
- Produces:
  - `ReviewSession({ filter?: { category?: VocabCategory; legalArea?: LegalArea; origin?: string } })`:
    - selector «Auto · Recognise · Recall · Use»;
    - pregunta, respuesta, botones Again/Hard/Good/Easy con la sugerencia preseleccionada;
    - resumen final «N reviewed · N correct».
  - Las páginas leen el filtro de `searchParams` (`?category=legal&area=ma`, `?origin=story:s-the-hedge`).
  - `VocabHome` (en `/vocab`) muestra:
    - «N due today» y «Review now»;
    - las categorías con «N in your deck · M in the bank»;
    - un buscador por término o traducción, que filtra en el cliente sobre `getVocab()` y las propias;
    - los enlaces «Your own words» y «Reported».
  - `/vocab/[category]` tiene «Add 10 new»: las 10 primeras entradas que no están en el mazo, empezando por C1/C2.
  - `CustomWordForm`:
    - si el término coincide con el banco (`bankIdForTerm`), muestra «This word is already in the bank» y un botón para añadir esa entrada;
    - guarda `id = "mine:" + newUid()`.
  - En cada ficha, «Report an error» con comentario opcional llama a `reportError`.

- [ ] **Step 1: Tests que fallan.**
  - `ReviewSession.test.tsx`, con 2 tarjetas debidas en fake-indexeddb:
    - responder bien la primera muestra «Good» preseleccionado;
    - al terminar aparece «2 reviewed».
    - Con «Recall» forzado, el modo es type o gap.
  - `CustomWordForm.test.tsx`:
    - sin término ni traducción, el botón «Save» está desactivado;
    - con un término del banco aparece «already in the bank».
  - `e2e/vocab.spec.ts`:
    1. `/vocab/legal` → «Add 10 new»;
    2. `/vocab` muestra «10 due»;
    3. «Review now» → responder una pregunta → «1 reviewed» al salir;
    4. abrir una historia → «Add to vocabulary» en una ficha → en `/vocab?origin=story:<id>` aparece.
- [ ] **Step 2:** Ejecutar los tests; deben fallar.
- [ ] **Step 3:** Implementar con el estilo existente (GroupedList, LargeTitle, `ChoiceList` para las opciones).
- [ ] **Step 4:** `npx vitest run` y `npx playwright test` pasan.
- [ ] **Step 5:** Commit: `feat(vocab): pantallas, repaso y añadir desde Read`.

### Task 9: Sincronización de Vocab con la cuenta

**Files:**
- Modify:
  - `scripts/migrate.ts` (tablas `vocab_card`, `vocab_review`, `vocab_custom`, `content_report`);
  - `src/server/syncSchema.ts` (`syncVocabBodySchema`);
  - `src/account/AccountSync.tsx`.
- Create:
  - `src/app/api/sync/vocab/route.ts`;
  - `src/vocab/sync.ts`; test `src/vocab/sync.test.ts`;
  - un caso en `e2e/account.spec.ts` (401 sin sesión).

**Interfaces:**
- Consumes: tablas Dexie de la Task 5.
- Produces:
  - `VocabPayload = { cards: DeckCard[]; reviews: Review[]; custom: CustomWord[]; reports: Report[] }`;
  - `syncVocab(send: (p: VocabPayload) => Promise<VocabPayload>): Promise<{ ok: boolean }>`:
    - sube todo lo local;
    - para cada tarjeta remota, gana la que tenga mayor `updatedAt`;
    - reviews y reports se unen por `uid`;
    - custom gana por `updatedAt`, y `deletedAt` se respeta;
    - emite `VOCAB_CHANGED` si cambia algo.
  - Servidor:
    - `vocab_card (user_id, item_id, data jsonb, updated_at bigint, primary key (user_id, item_id))`: upsert solo si `excluded.updated_at > vocab_card.updated_at`;
    - `vocab_review (id text pk, user_id, item_id, at, rating, mode, correct)`;
    - `vocab_custom (user_id, id, data jsonb, updated_at, primary key (user_id, id))` con la misma regla;
    - `content_report (id text pk, user_id, item_id, comment, at)`.
  - `AccountSync` llama a `syncVocab(sendVocabToServer)` y escucha `VOCAB_CHANGED`.

- [ ] **Step 1: Test que falla.** `sync.test.ts`:
  - Review Focus 5:
    - la tarjeta local con `updatedAt` 100 frente a la remota con 200: gana la remota;
    - con 300 frente a 200, se envía la local y se conserva;
    - una tarjeta con `removedAt` remoto no reaparece como activa.
  - Las reviews no se duplican tras dos sincronizaciones.
  - Si `send` lanza un error, todo queda igual.
- [ ] **Step 2:** Ejecutar el test; debe fallar.
- [ ] **Step 3:** Implementar. Ejecutar `npm run db:migrate` contra Neon: solo crea tablas nuevas con `if not exists`.
- [ ] **Step 4:** Tests unitarios y e2e en verde.
- [ ] **Step 5:** Commit: `feat(vocab): sincronización con la cuenta`.

### Task 10: Verificación final y despliegue

- [ ] **Step 1:** Ejecutar `npm run validate:content`, `npx vitest run`, `npx tsc --noEmit`, `npx eslint .` (solo deben quedar los 2 errores antiguos) y `npx playwright test`.
- [ ] **Step 2:** Revisar en el navegador local:
  - Today, Read, una historia con «Add to vocabulary», Vocab, un repaso de cada nivel, Legal English, Exam y Account;
  - no debe quedar texto en español fuera de traducciones.
- [ ] **Step 3:** `git pull --rebase origin main`, `git push` y comprobar en producción:
  - `/read` muestra «30 stories»;
  - `/leer` redirige;
  - `/api/sync/vocab` responde 401 sin sesión;
  - `sw.js` está en v8.
