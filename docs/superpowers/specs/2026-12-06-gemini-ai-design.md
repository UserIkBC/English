# IA con Gemini (writing, fallos, ejemplos y asistente): diseño

Fecha: 2026-12-06. Continúa `2026-12-06-english-immersion-and-vocab-design.md` y `2026-12-06-vocab-practice-and-expansion-design.md`. Lo que ellos fijaron sigue en vigor, salvo lo que este documento cambie.

## 1. Intención

Iker es B2, futuro abogado mercantil, y su objetivo es el C1 de Linguaskill General con contenido C2 habitual. Quiere meter Gemini en la app, **sin gastar un euro**, para cuatro cosas:

1. **Corregir writings**, solo de examen: las dos tareas de Linguaskill General.
2. **Explicar fallos.** Cuando falla en la práctica o el repaso, saber por qué su respuesta no encaja.
3. **Crear ejemplos nuevos** de una palabra.
4. **Un asistente integrado** al que preguntar cosas y que **también actúe** en la app (elección de Iker: «responder y actuar»).

Indicación expresa de Iker: **no centrarse en el inglés jurídico.** Ese tema es solo del apartado Legal English. Todo lo de IA sigue el formato y el contenido del examen.

## 2. Objetivos

1. **Sección Writing en Exam** con las dos partes del formato actual, enunciados propios, contador de palabras y cronómetro opcional. Corrección con nota estimada, criterios, errores marcados y consejos para subir de nivel. Los intentos se guardan en la cuenta.
2. **Botón «Why is this wrong?»** tras un fallo en la práctica o el repaso, que abre el asistente con la explicación.
3. **Botón «More examples»** en la ficha de cada palabra: 3 frases nuevas de estilo examen. Las que se guarden pasan a la cuenta y salen en los ejercicios.
4. **Asistente** en un panel lateral, disponible en todas las pantallas:
   - sabe qué hay en pantalla;
   - responde en español por defecto, o en inglés si se le escribe en inglés;
   - ejecuta las acciones de §7.4;
   - guarda las conversaciones en la cuenta.

## 3. No-objetivos

- Speaking, audio y voz.
- Writing de Linguaskill Business (el informe).
- Inglés jurídico fuera del apartado Legal.
- Una nota oficial. La nota de la IA es **orientativa** y la app lo dice.
- Planes de pago, facturación de Google o AI Gateway de Vercel (este último tiene coste).
- Que la IA reescriba el banco de vocabulario o los ítems de examen.

## 4. Anti-objetivos (sería un fracaso aunque funcione)

- **Que cueste dinero.** Solo plan gratuito, sin facturación activada.
- **Que la clave se vea en el navegador o en el código.**
- **Que el asistente cambie la cuenta sin confirmar.** Añadir o quitar palabras siempre pide confirmación.
- **Que la app deje de funcionar sin IA.** Sin conexión, sin clave o con el cupo agotado, todo lo demás sigue igual y la IA lo dice con un aviso claro.
- **Que una página o un texto pegado haga actuar al asistente.** Solo puede usar las acciones de la lista y nunca escribe en la cuenta sin confirmación.

## 5. Restricciones

- **Stack actual:** Next.js 16.5 (App Router, cache components), React 19, TypeScript, Zod 4, Dexie, Better Auth y Neon Postgres en Vercel. Antes de escribir código de Next hay que leer `node_modules/next/dist/docs/`.
- **Coste cero.** Hay que contar con que el plan gratuito de Gemini puede ser muy justo. Las cifras publicadas varían entre unas 20 y 1.500 peticiones al día para los modelos Flash, y los límites son por proyecto de Google. El diseño ahorra peticiones (§8).
- **La clave la pone Iker**, no Claude. La crea gratis en Google AI Studio sin activar facturación, y la añade en las variables de entorno de Vercel y en `.env.local`.
- **Todo se guarda en la cuenta**, siguiendo el patrón de sincronización que ya existe: Dexie en el dispositivo y rutas `/api/sync/*` con la sesión.
- **Interfaz en inglés**, como el resto de la app. Las explicaciones de la IA van en español.
- **Solo ordenador** por ahora.

## 6. Enfoques

Se consideraron tres. **Elegido: A.**

| | Enfoque | Por qué |
|---|---|---|
| **A** | AI SDK de Vercel (`ai`, `@ai-sdk/google`, `@ai-sdk/react`) con el proveedor de Google directo y la clave propia | Trae el texto que aparece mientras se escribe (streaming), las herramientas que ejecuta el cliente con confirmación (el mazo vive en Dexie) y respuestas con forma fija validadas con Zod. Tiene un modelo de prueba (`ai/test`) para los tests. Son 3 paquetes gratuitos. |
| B | `@google/genai` a mano | Un solo paquete, pero hay que programar el streaming, el bucle de herramientas y el estado del chat. Más código y más fallos, sin ganar nada. |
| C | Llamar a Gemini desde el navegador | Descartado: expone la clave. |

Se usa el proveedor de Google directo y no AI Gateway porque Gateway cobra y Iker quiere usar su clave gratuita.

## 7. Diseño

### 7.1 Servidor y modelo

- **Clave:** `GOOGLE_GENERATIVE_AI_API_KEY`, la variable por defecto de `@ai-sdk/google`. Solo se lee en el servidor.
- **Modelo:** `GEMINI_MODEL`, con valor por defecto el Flash gratuito vigente; `GEMINI_FALLBACK_MODEL` es el Flash-Lite gratuito. Al planificar se comprueban los nombres actuales en AI Studio. Si el principal devuelve 429 (cupo agotado), se reintenta una vez con el de reserva.
- **Rutas nuevas:** todas exigen sesión (401 sin ella) y validan la entrada con Zod.
  - `POST /api/ai/chat`: asistente, con streaming y herramientas.
  - `POST /api/ai/grade-writing`: corrección con salida estructurada.
  - `POST /api/ai/examples`: ejemplos con salida estructurada.
- **Límite diario propio por usuario en el servidor** (la app solo admite una cuenta, así que basta para proteger el cupo del proyecto de Google): tabla `ai_usage(user_id, day, count)` y tope `AI_DAILY_LIMIT` (por defecto 50). Cada llamada a Google cuenta, también los reintentos. El día cambia a medianoche de Europe/Madrid.
  - Al pasarlo, responde 429 con un mensaje claro: «Daily AI limit reached — back tomorrow.»
  - Si Google responde 429, devuelve lo mismo, distinguiendo «cupo de Google agotado».
- **Topes de tamaño de entrada:**
  - writing: hasta 4.000 caracteres;
  - mensaje de chat: hasta 2.000;
  - historial enviado: los últimos 20 mensajes;
  - contexto de pantalla: hasta 3.000 caracteres.
- **Sin clave configurada:** las rutas responden 503 «AI not configured» y la interfaz esconde o desactiva los botones de IA con ese aviso.

### 7.2 Writing (Exam › Writing)

**Formato.** Es el formato de Linguaskill General desde el 8-oct-2025, según la página oficial de formato de Cambridge:

| Parte | Tarea | Mínimo recomendado | Peso |
|---|---|---|---|
| Parte 1 | Email | 50 palabras | 25 % |
| Parte 2 | Ensayo | 250 palabras | 75 % |

- El módulo completo dura 55 minutos.
- La página oficial no detalla el tiempo de cada parte. **Decisión de Claude:** 15 min para la parte 1 y 40 para la parte 2.
- **Ojo:** antes se le dijo a Iker «180 palabras, ensayo, artículo, informe o reseña». Eso era el formato antiguo. Este documento lo corrige.

**Enunciados.** Son contenido propio en `content/writing/`, validado con Zod como el resto del contenido:

| Parte | Cantidad | Qué incluye cada enunciado |
|---|---|---|
| Parte 1 | 15 enunciados | Situación breve, email de entrada y 3 puntos que tratar |
| Parte 2 | 15 enunciados | Pregunta de ensayo de temas generales de examen (trabajo, educación, tecnología, medio ambiente, sociedad, ocio…) |

- **Formato del email de entrada:** con 3 puntos, como en el formato clásico. Es una decisión de Claude, porque la página actual no detalla la entrada de la parte 1.
- **Temas:** sin derecho, por indicación de Iker.

**Pantallas.**
- `/exam/writing`: las dos partes, el historial de intentos (fecha, parte, nota) y «Start».
- `/exam/writing/[part]`:
  - el enunciado elegido al azar, con prioridad a los no hechos;
  - el área de texto;
  - el contador de palabras, con aviso si no llega al mínimo, pero se puede corregir igual;
  - el cronómetro opcional;
  - «Get feedback».
- **Borrador:** se guarda solo en el dispositivo mientras escribe.

**Corrección.** Salida estructurada con este esquema Zod:

- `overall`: `{ cefr: "B1"|"B2"|"C1"|"C2", scale: number }`. `scale` sigue la escala de la app y reutiliza `cefrFor` de `src/exam/mock.ts` (140 = B1, 160 = B2, 180 = C1; C2 de 200 a 210).
- `criteria`: puntuación de 0 a 5 y un comentario en español para cada criterio:
  - `content`
  - `communicativeAchievement`
  - `organisation`
  - `language`

  Son los cuatro criterios habituales de Cambridge Writing. **Decisión de Claude:** Linguaskill da una sola nota, así que estos criterios son orientativos.
- `errors`: lista de `{ quote, correction, explanation (es), kind: "grammar"|"vocabulary"|"spelling"|"punctuation"|"style"|"task" }`. Cada `quote` debe aparecer literal en el texto. El servidor descarta las que no aparezcan.
- `strengths`: 1 a 3 puntos fuertes.
- `nextLevel`: 2 a 4 consejos para subir de nivel.

Además:
- **Peso por parte:** el prompt de corrección indica la parte y su peso, y pide no inventar texto del alumno.
- **Resultado en pantalla:** la nota y los criterios arriba, y debajo el texto con los fragmentos de `errors` subrayados (al pasar o pulsar, la corrección y la explicación). Luego los puntos fuertes y los consejos.
- **Aviso:** «AI estimate — not an official Cambridge score.»

**Guardado.**
- **En el dispositivo:** tabla Dexie `writingAttempts` (`uid, part, promptId, text, words, durationMs, result, at`).
- **En la cuenta:** `/api/sync/writing` con la tabla `writing_attempt`; `result` va como JSONB. Es el mismo patrón que `mocks`.
- **Sin conexión:** si no hay conexión al corregir, el intento se guarda sin `result` y se puede corregir después desde el historial.

### 7.3 Explicar fallos

- **Dónde sale:** tras una respuesta incorrecta en `QuestionView`, que lo usan práctica y repaso, aparece «Why is this wrong?».
- **Qué hace:** pulsarlo **abre el asistente** y envía un mensaje preparado con la palabra, el tipo de pregunta, la frase, la respuesta de Iker y la correcta: «Explain in Spanish why my answer is wrong here…».
- **Por qué así:** un solo mecanismo, guardado en la cuenta como conversación, y la explicación da pie a seguir preguntando.
- **Cupo:** no se llama a la IA si no se pulsa.

### 7.4 Asistente

**Panel.**
- Lo abre un botón fijo con el icono de chat en todas las páginas, en la esquina inferior derecha, por encima de la navegación.
- Es un panel lateral derecho de unos 380 px que no tapa la navegación.
- Tiene la lista de conversaciones, «New chat» y la conversación actual.

**Contexto de pantalla.** Un contexto de React, `AiScreenContext`, donde cada página publica un resumen de lo que hay en pantalla:
- la ruta;
- el título;
- en ejercicios: pregunta, opciones, respuesta dada y respuesta correcta si ya se respondió;
- en lecturas y reading: el texto, recortado;
- en writing: el enunciado y el borrador.

Se envía con cada mensaje, con un tope de 3.000 caracteres.

**Comportamiento.** Lo marca el prompt de sistema:
- es un tutor de inglés centrado en Linguaskill General (formato y contenido del examen) para un hispanohablante B2 que apunta a C1 y C2;
- responde en español salvo que se le escriba en inglés;
- el inglés jurídico solo entra si Iker está en Legal English o lo pide;
- es breve y no inventa datos del examen;
- para temas ajenos al inglés, lo dice con amabilidad y redirige.

**Acciones.** Son herramientas que se ejecutan en el cliente, porque el mazo y el historial viven en Dexie:

| Herramienta | Qué hace | ¿Confirma? |
|---|---|---|
| `addToDeck({ terms[] })` | Busca cada término en el banco. Si existe, lo añade con `addToDeck`. Si no, propone crearlo como palabra propia, con traducción y ejemplo dados por la IA. | Sí: tarjeta con la lista y «Confirm» / «Cancel» |
| `removeFromDeck({ terms[] })` | Quita del mazo los términos encontrados. | Sí |
| `startPractice({ filters })` | Navega a `practiceHref(filters)`, con los filtros validados por `sanitizeFilters`. | No |
| `openExamTask({ skill: "reading"\|"listening"\|"writing", type? })` | Navega a la tarea: `/exam/reading/[type]`, `/exam/listening/[type]` o `/exam/writing/[part]`. | No |
| `getMyProgress()` | Devuelve un resumen. La IA lo usa para «¿qué fallo más?». | No (solo lectura) |
| `showQuiz({ title, questions[] })` | Muestra en el chat un mini-ejercicio interactivo (elección o hueco, con respuesta y explicación). No se guarda en el mazo. | No |

El resumen de `getMyProgress()` incluye:
- palabras con más fallos en el repaso, según `vocabReviews`;
- aciertos por tipo de reading y listening, según `attempts`;
- últimas notas de writing con sus tipos de error más repetidos.

La práctica libre no guarda historial, como ya fijó el diseño anterior, así que no cuenta.

Cualquier otra acción que la IA intente no existe. El cliente solo registra las de la tabla.

**Conversaciones guardadas.**
- **En el dispositivo:** tabla Dexie `aiChats` (`id, title, messages, updatedAt, deletedAt`).
- **En la cuenta:** `/api/sync/ai-chats`, con la tabla `ai_chat` (`messages` en JSONB).
- **Conflictos:** gana la escritura más reciente por `updatedAt`, como `prefs`.
- **Tope:** 100 conversaciones y 200 mensajes por conversación. Se descartan las más antiguas.

### 7.5 Ejemplos nuevos

- **Dónde sale:** en la ficha de cada palabra (`/vocab/item/[id]`) aparece «More examples». Llama a `/api/ai/examples` con el término, la traducción, la definición y los ejemplos que ya tiene.
- **Qué devuelve:** 3 frases de estilo examen y nivel C1. Solo son de contexto legal si la palabra es de la categoría `legal`.
- **Comprobación:** cada frase debe contener el término según `termRegex`. El servidor descarta las que no lo cumplan; si quedan menos de 2, reintenta una vez.
- **Guardar:** cada frase tiene «Save». Las guardadas van a la tabla Dexie `vocabExtraExamples` (`uid, itemId, sentence, at, deletedAt`) y a la cuenta con `/api/sync/vocab`, que ya existe y se amplía con un campo opcional `extraExamples` (por compatibilidad con clientes antiguos), guardado en una tabla nueva `vocab_extra_example` (`id = uid`, `user_id`, `item_id`, `sentence`, `at`, `deleted_at`).
- **Uso en ejercicios:** `resolveItems` y `itemFromBank` añaden los ejemplos guardados al final de `examples`, así que los modos de gap, partícula y demás los usan.

### 7.6 Navegación y migración

- **Exam:** añade la sección «Writing» con «Part 1 · Email» y «Part 2 · Essay».
- **`scripts/migrate.ts`:** crea `ai_usage`, `writing_attempt`, `ai_chat` y `vocab_extra_example`. Hay que ejecutar `npm run db:migrate` **antes** de desplegar.
- **Service worker:**
  - `/exam/writing` y sus partes van en la caché sin conexión;
  - las rutas `/api/ai/*` nunca se cachean.

## 8. Ahorro de cupo

- **Nada se llama a la IA solo:** siempre hay un botón o un mensaje de Iker.
- **Explicar fallos y ejemplos:** una petición por pulsación.
- **Asistente:** cada mensaje cuesta 1 petición, más 1 por cada acción que la IA ejecute y tras la cual siga escribiendo. Para que la mayoría cueste 1 o 2:
  - `startPractice` y `openExamTask` cierran el turno sin pedir otra respuesta;
  - `getMyProgress` sí la pide;
  - las de confirmar, tras «Confirm», cierran con un mensaje local («Added 2 words.») sin volver a llamar a la IA.
- **Corrección:** el resultado se guarda y no se vuelve a pedir al reabrirlo.
- **Contador:** el panel muestra «AI today: N / limit» con el contador del servidor.

## 9. Errores y estados

| Situación | Qué ve Iker |
|---|---|
| Sin sesión | La IA se oculta y aparece «Sign in to use AI». |
| Sin clave en el servidor | «AI not configured.» |
| Sin conexión | Los botones de IA aparecen desactivados con «Offline». El writing se guarda para corregirlo luego. |
| Límite propio o de Google | «Daily AI limit reached — try again tomorrow.» El resto de la app sigue igual. |
| Respuesta mal formada (corrección o ejemplos) | Un reintento. Si vuelve a fallar: «Couldn't get feedback, try again.» El texto no se pierde. |

## 10. Pruebas

- **Unitarias (Vitest)** con `MockLanguageModel` de `ai/test`:
  - esquemas de corrección y ejemplos;
  - descarte de `quote` que no aparece y de ejemplos sin el término;
  - límite diario y 401/503/429 de las rutas;
  - herramientas del cliente, incluidos confirmar o cancelar, la validación de filtros y que una herramienta desconocida se ignore;
  - contador de palabras;
  - sincronización de las tablas nuevas.
- **E2E (Playwright)** con las rutas `/api/ai/*` simuladas mediante `page.route`, sin llamar a Google:
  - escribir un writing y ver la corrección;
  - fallar una pregunta y pulsar «Why is this wrong?»;
  - pedir al asistente «add albeit to my deck» y confirmar;
  - pedir una práctica y ver que abre `/vocab/practice?…`.
- **Prueba real:** una sola, a mano en producción, cuando Iker haya puesto la clave.

## 11. Lo que queda al constructor

- Nombres exactos de componentes y archivos (siguiendo `src/<área>/`) y los estilos, que siguen la estética de la app.
- Redacción de los prompts de sistema, dentro de lo fijado en §7.
- Los 30 enunciados de writing, dentro de §7.2.
- La API exacta del AI SDK instalado. Se lee su documentación en `node_modules/ai/docs/` tras instalarlo, sin fiarse de versiones recordadas.

## 12. Decisiones tomadas por Claude (revisables)

- Tiempos de 15 y 40 minutos por parte, y email de entrada con 3 puntos en la parte 1.
- Los 4 criterios de la corrección, aunque Linguaskill dé una sola nota.
- «Why is this wrong?» abre el asistente en vez de tener una explicación aparte.
- `AI_DAILY_LIMIT` de 50 por defecto.
- Modelo de reserva Flash-Lite cuando el cupo se agota.
- Topes: 100 conversaciones y 200 mensajes por conversación.
- `showQuiz` vive solo en el chat y no se guarda en el mazo.
- Los reintentos cuentan para el límite diario, que se reinicia a medianoche de Madrid.
- Tabla `vocab_extra_example` para los ejemplos guardados (añadida tras la revisión).
