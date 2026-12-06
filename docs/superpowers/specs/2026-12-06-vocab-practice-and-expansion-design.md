# Más vocabulario + práctica personalizable — diseño

Fecha: 2026-12-06. Continúa el diseño `2026-12-06-english-immersion-and-vocab-design.md`. Todo lo que aquel fijó sigue en vigor salvo lo que este cambie.

## 1. Intención

Iker (B2, futuro abogado mercantil, objetivo Linguaskill C1 con contenido C2 habitual) quiere aparcar el examen y centrarse en el vocabulario: phrasal verbs, falsos amigos, colocaciones, modismos «y todas esas cosas». Pide dos cosas:

- **Mucho más contenido.**
- **Ejercicios muy personalizables.** Filtrar por tema, los phrasal verbs por su verbo, etc., «para poder estudiarlos de una mejor manera y practicarlos».

Eligió la **opción C**: práctica libre sobre cualquier selección filtrada, que no toca el calendario de repaso, y al terminar puede añadir a su baraja las que falló. Eligió el **enfoque A**: ampliar el esquema, el banco y los tipos de pregunta que ya existen.

## 2. Objetivos

1. **Ampliar el banco** de 509 a unas 1.500 entradas, con peso C1/C2. Los objetivos por categoría están en §6.2.
2. **Etiquetar cada entrada con 1–3 temas**, las nuevas y las 509 actuales.
3. **Crear la página `/vocab/practice`.** Filtros combinables, conteo en vivo, número y tipos de pregunta elegibles, sesión libre y resumen con «Add missed to my deck».
4. **Añadir dos tipos de pregunta nuevos:**
   - `particle`: elegir la partícula o preposición que falta;
   - `form`: formación de palabras, escribiendo la forma correcta a partir de la raíz.
5. **Recordar los filtros entre visitas, guardados en la cuenta** (decisión de Iker).

## 3. No-objetivos

- **Nada del examen** (Writing, Speaking, Reading, Listening).
- **No hay corrección con IA.**
- **No se rediseña el repaso espaciado.** FSRS, niveles y baraja se quedan como están, salvo que los dos modos nuevos también puedan salir en el repaso (§7.4).
- **No se guarda un historial de práctica libre.** La práctica no deja rastro salvo lo que el usuario añada a la baraja.

## 4. Anti-objetivos (sería un fracaso aunque funcione)

- **Contenido de relleno:** ejemplos artificiales, traducciones dudosas o entradas casi repetidas para llegar a la cifra. La calidad manda sobre el número; si una categoría no da para su objetivo con calidad, se queda corta.
- **Filtros que devuelven cero sin explicar por qué**, o una práctica que no arranca con selecciones pequeñas.
- **Que practicar libremente altere el calendario de repaso.**
- **Texto de interfaz en español.** La interfaz sigue entera en inglés; solo `translation` y `spanishLaw` van en español.

## 5. Enfoques considerados

- **A. Ampliar lo existente (elegido).** Se añaden `topics` al esquema, el verbo y la partícula se derivan del término, y una página de práctica reutiliza `buildQuestion` con un conjunto filtrado del banco. Así hereda validación, sincronización y modo sin conexión. Coste: los ejercicios se parecen a los del repaso.
- **B. Módulo de práctica aparte con ejercicios propios.** Da más variedad, pero duplica lógica probada y cuesta más.
- **C. Temas en un archivo aparte.** Es más rápido al principio, pero son dos fuentes que mantener sincronizadas a mano sobre más de 1.000 entradas.

## 6. Contenido

### 6.1 Esquema (`src/content/schema/vocab.ts`)

- **`TOPICS`** (ids en inglés, etiquetas en `labels.ts`):
  - `work-business` (Work & business), `money` (Money & finance), `law` (Law), `communication` (Communication);
  - `emotions-character` (Emotions & character), `relationships` (Relationships), `society-politics` (Society & politics);
  - `health` (Health), `technology` (Technology), `travel-daily-life` (Travel & daily life).
- **`topics: z.array(z.enum(TOPICS)).min(1).max(3)`** es obligatorio en todas las entradas. Las de categoría `legal` deben incluir `law`.
- **Tres categorías nuevas** en `VOCAB_CATEGORIES`:
  - **`confusable`**: palabras que se confunden (*affect/effect*, *rise/raise*). `confusables` es obligatorio y apunta al otro u otros términos, que también son entradas del banco.
  - **`dependent-preposition`**: verbo, adjetivo o sustantivo con su preposición (*rely on*, *aware of*, *in charge of*). El término incluye la preposición.
  - **`word-formation`**: el término es la forma derivada (*indecisive*). El campo nuevo `root` (obligatorio en esta categoría, prohibido en las demás) es la raíz que da el enunciado (*decide*). El campo opcional `family` lista otras formas (*decision*, *decisively*).
- **El verbo y las partículas de los phrasal verbs no se escriben a mano.** Se derivan con `phrasalParts(term) → { verb, particles[] }`:
  - el verbo es la primera palabra;
  - las partículas son las palabras siguientes que están en una lista cerrada (`up down off out in on over through away back across along around about by for into after ahead apart forward together with`);
  - los huecos de objeto (*someone*, *something*) se ignoran.
- **Regla de validación:** todo phrasal verb debe tener al menos una partícula reconocida.
- **Unicidad:** no puede haber dos entradas con el mismo `term` (sin distinguir mayúsculas) en la misma categoría.

### 6.2 Objetivos de volumen

| Categoría | Ahora | Objetivo |
|---|---|---|
| phrasal-verb | 94 | ~300 |
| collocation | 50 | ~250 |
| false-friend | 64 | ~150 |
| idiom | 40 | ~150 |
| confusable | 0 | ~100 |
| dependent-preposition | 0 | ~150 |
| word-formation | 0 | ~150 |
| legal, linking-formal, general-c1 | 261 | sin cambio (solo se etiquetan) |

- **Niveles en el contenido nuevo:** como mucho un 20 % de B2, cerca del 50 % de C1 y cerca del 30 % de C2.
- **Temas:** que cada uno tenga al menos 40 entradas al final.
- **Phrasal verbs:** priorizar los verbos base más productivos (*get, put, take, come, go, bring, set, turn, carry, break, look, make, give, run, hold, keep, fall, pull*) para que filtrar por verbo dé grupos útiles.

### 6.3 Calidad

- **Mismas reglas que el diseño anterior:**
  - 1 o 2 ejemplos naturales en los que aparece el término;
  - `misuse` con su explicación;
  - `definition` y `notes` en inglés;
  - `translation` en español.
- **En `word-formation`**, al menos un ejemplo admite convertir la forma en hueco con la raíz entre paréntesis.
- **Todo pasa `npm run validate:content`.**
- **El contenido se escribe por tandas**, una o dos categorías cada vez. El constructor decide el reparto.

## 7. Práctica (`/vocab/practice`)

### 7.1 Filtros

- **Category:** varias a la vez. Ninguna marcada equivale a todas.
- **Topic:** varios a la vez.
- **Level:** B2, C1 o C2, varios a la vez.
- **Verb** y **Particle:** solo visibles cuando la selección contiene phrasal verbs. Son desplegables con las opciones que existen en la selección actual, ordenadas por frecuencia y con el número entre paréntesis.
- **Legal area:** solo visible con `legal` seleccionado.
- **Deck:**
  - `Any`;
  - `In my deck` (solo cartas activas, no retiradas);
  - `Not in my deck yet`.
- **Search:** texto libre sobre el término y la traducción.
- **Include my own words:** casilla, desmarcada por defecto. Las palabras propias no tienen tema ni nivel, así que con un filtro de tema o nivel activo se excluyen.

Junto a los filtros se ve siempre «N entries match». Con 0 coincidencias se muestra qué filtro vaciar (el último que se cambió) y el botón Start queda desactivado. Hay un botón «Reset filters».

### 7.2 Sesión

- **Questions:** 10, 20 o 30, o «All (max 50)». Si hay menos entradas que preguntas, cada entrada sale una vez y la sesión es más corta. No se repiten entradas dentro de una sesión, salvo «Practise missed again».
- **Exercise types:** casillas agrupadas:
  - Recognise: `flip-en`, `flip-es`, `choice`, `match`;
  - Recall: `type`, `gap`;
  - Use: `context`, `distinguish`;
  - Nuevos: `particle`, `form`.

  Por defecto: «Mixed» (todas marcadas). Para cada entrada se elige al azar entre los tipos marcados que le sirven. Si ninguno le sirve, la entrada se salta y se cuenta en el resumen («3 skipped: no exercise of the chosen types fits them»). Si ninguna entrada encaja, Start se desactiva con ese mensaje.
- **Respuestas:** se corrigen igual que en el repaso, mostrando la respuesta correcta y el ejemplo. No hay botones de nota (Again, Good…): Next pasa a la siguiente.
- **Resumen:**
  - «N correct of M»;
  - lista de falladas con su traducción, cada una con «Add» (o «In your deck ✓»);
  - «Add all missed to my deck»;
  - «Practise missed again», solo con las falladas;
  - «New session», que vuelve a los filtros.

  Las que se añaden entran como cartas nuevas con origen `bank` (o `mine` para palabras propias), igual que con «Add to vocabulary».
- **Nada de la práctica escribe** en `vocabCards` ni en `vocabReviews`, salvo los botones de añadir.

### 7.3 Persistencia y entradas

- **Filtros recordados en la cuenta** (decisión de Iker: «quiero que se recuerden en la cuenta»).
  - Los últimos filtros y opciones de sesión se guardan como una preferencia `practiceFilters` con `updatedAt`.
  - En local van en una tabla nueva de Dexie, `prefs` (`&key`, versión 5 de la base). En la cuenta van en una tabla nueva, `user_pref` (`user_id`, `key`, `data jsonb`, `updated_at`; clave primaria `(user_id, key)`).
  - Viajan en la sincronización de vocabulario como un campo opcional `prefs`. Gana el `updatedAt` más reciente, igual que las cartas. Un cliente antiguo que no envía `prefs` sigue funcionando.
  - Al abrir la práctica se restauran, también en otro ordenador después de sincronizar.
  - Hay que añadir la tabla a `scripts/migrate.ts` y ejecutar la migración en Neon antes de desplegar.
- **Query string:** `/vocab/practice` acepta los parámetros `category`, `topic`, `verb`, `particle`, `level` y `area`, que tienen prioridad sobre lo recordado. Se leen con `useSearchParams` dentro de Suspense, como el resto.
- **Enlaces que la abren ya filtrada:**
  - Vocab home: tarjeta «Practice»;
  - cada página de categoría: «Practise this category»;
  - la ficha de un phrasal verb: «Practise all with *get*»;
  - en Legal English, cada área: «Practise this area».
- **Vocab home** gana un bloque «Browse by topic», con un enlace por tema a la práctica filtrada.
- **Sin conexión:** `/vocab/practice` entra en el SHELL del service worker. Hay que subir la versión.

### 7.4 Tipos de pregunta nuevos (`questions.ts`)

- **`particle`**: para `phrasal-verb` y `dependent-preposition` con ejemplo.
  - Se toma el ejemplo, se reemplaza la última partícula o preposición del término (tal como aparece en la frase) por el hueco y se muestran 4 opciones: la correcta y 3 de la lista cerrada de partículas, o de preposiciones frecuentes (`on of to for with in at about from by`).
  - Si la frase no permite localizar la partícula, el tipo no aplica a esa entrada.
- **`form`**: para `word-formation` con ejemplo.
  - Se muestra el ejemplo con el término convertido en hueco y `(ROOT)` en mayúsculas detrás. Se escribe la respuesta.
  - Se acepta la forma tal como aparece en la frase.
- **Nivel en el repaso espaciado:** los dos tipos son de nivel Recall y pueden salir también en el repaso. `particle` se añade a Recall junto a `type` y `gap`; `form` sustituye a `gap` en las entradas de `word-formation`.

## 8. Restricciones

- **Coste cero:** sin servicios de pago ni APIs de IA en la app.
- **Uso en ordenador primero.**
- **Interfaz en inglés.**
- **TDD:** cada cambio de comportamiento con su test, que se ve fallar primero. Se mantienen en verde la suite de Vitest, Playwright, `tsc` y `validate:content`. En el linter solo pueden quedar los 2 errores antiguos.
- **Next.js 16 en modo cache-components:** las páginas leen la query string en el cliente dentro de Suspense.
- **Compatibilidad hacia atrás:**
  - los ids actuales del banco no cambian, porque los usan las cartas guardadas;
  - Dexie pasa a la versión 5 solo añadiendo la tabla `prefs`, sin tocar las demás;
  - la sincronización solo gana el campo opcional `prefs`; el resto no cambia.
- **Tamaño del banco en el cliente:** pasará de ~100 KB a unos ~300 KB comprimidos. Se acepta por el uso en ordenador.

## 9. Lo que queda al constructor

- El orden de las tandas de contenido y cuántas entradas lleva cada commit.
- La maquetación exacta de la página de práctica, dentro del estilo actual (`vocab.module.css`, componentes de `ui/`).
- Cómo se reparte el código entre módulos (`practice.ts` para el filtrado y la selección, el componente de sesión, etc.). La sesión de práctica puede reutilizar las piezas de presentación de `ReviewSession` o extraerlas a componentes compartidos.
- Qué temas asignar a cada entrada existente, con criterio de uso real.

## 10. Decisiones tomadas tras la revisión del constructor

Las tomó el diseñador; Iker puede corregirlas al leer.

1. **Quién revisa el contenido y cuánto hace falta.**
   - El constructor escribe y revisa cada tanda con una lista de comprobación: traducción, naturalidad del ejemplo, explicación del `misuse`, nivel y temas. Iker no revisa tanda a tanda, y los errores que encuentre los marca con «Report an error».
   - Los objetivos de §6.2 son orientativos. Cada categoría debe llegar al menos al 60 % de su objetivo. Por debajo, el informe final explica por qué.
2. **Solapamiento con entradas existentes.**
   - Las 509 entradas mantienen su categoría y su id.
   - El contenido nuevo no puede repetir un término que ya exista en ninguna categoría. Por ejemplo, *give rise to* sigue como colocación y no se crea otra vez como preposición dependiente.
3. **Términos repetidos entre categorías.**
   - A partir de ahora, la unicidad del `term` es en todo el banco, no por categoría.
   - El par ya existente `exit` (falso amigo y jurídico) se admite como excepción explícita en el validador.
   - `bankIdForTerm` devuelve la primera entrada en el orden del banco, de forma determinista.
4. **Palabras propias en la práctica.**
   - «Include my own words» incluye las palabras escritas a mano y las añadidas desde historias.
   - Con esa casilla marcada, se filtran solo por categoría y búsqueda.
   - Cualquier filtro de tema, nivel, verbo, partícula o área las excluye, aunque internamente tengan nivel C1.
5. **Lista cerrada de partículas.**
   - Se amplía con `aside round from to` para que *set aside*, *get round* y *stem from* sigan siendo phrasal verbs válidos.
   - La lista vive en el esquema y se puede ampliar.
6. **Qué tipos de pregunta sirven para cada entrada.**
   - Una función compartida `applicableModes(item)` dice qué tipos se pueden construir de verdad para una entrada: por ejemplo, `particle` solo si se localiza la partícula en la frase.
   - La usan la práctica, para saltar entradas, y el repaso, que solo ofrece un modo si es aplicable, con la misma caída al nivel inferior de ahora.
   - Las palabras de historias y las propias pueden recibir `particle` si cumplen la condición.
7. **Qué ejemplo se usa.**
   - `particle`, `form` y `gap` usan el primer ejemplo con el que se puede construir la pregunta.
   - En `word-formation`, el validador exige que al menos un ejemplo lo permita.
