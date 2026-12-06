# Inmersión total en inglés + sección Vocab — diseño

Fecha: 2026-12-06. Amplía `docs/2026-12-05-app-ingles-design.md` (el diseño general aprobado). Donde este documento no diga nada, manda aquel; donde lo contradiga, manda este.

## 1. Intención

Iker (B2, futuro abogado mercantil, objetivo Linguaskill C1 ≥ 180 en 3-4 meses, con contenido C2 frecuente) quiere **inmersión total**: toda la app en inglés. La única excepción es lo que sirve para fijar el significado de una palabra: la **traducción al español** de cada entrada de vocabulario y de cada expresión clave, y el **equivalente en derecho español** de los términos jurídicos.

Además quiere empezar ya con **Vocab**: Legal English, phrasal verbs, falsos amigos, etc., con repaso espaciado.

## 2. Objetivos

1. **Interfaz en inglés:** menús, botones, títulos, avisos, estados vacíos, errores, fechas («Sunday, 6 December»), saludos, metadatos de la PWA (`lang="en"`), textos de la cuenta y del simulacro.
2. **Contenido en inglés:**
   - explicaciones de todas las respuestas de Reading (176 ítems) y Listening (60), en inglés claro de nivel B2-C1;
   - nombre, descripción y consejo de cada tipo de tarea;
   - en las 30 historias: tema, resumen, reflexión y explicación de las preguntas.
   - Se mantienen en español: el campo `translation` de las expresiones de las historias y de las entradas de vocabulario, y el equivalente en derecho español.
3. **Vocab** según §7.3 del diseño general, con un primer banco de ~500 entradas y las 6 formas de repaso.

## 3. No-objetivos

- No hay selector de idioma ni sistema de internacionalización: la app es solo en inglés.
- No se hacen en esta fase Notas, Speaking, la búsqueda de cualquier palabra en un diccionario integrado ni la personalización (§6 del diseño general).
- No se añaden más historias ni ejercicios: solo se reescriben sus explicaciones.

## 4. Anti-objetivos (sería un fracaso aunque funcione)

- Que quede español suelto en la interfaz, sobre todo en sitios poco visitados (errores, estados vacíos, la cuenta, el service worker sin conexión).
- Explicaciones en inglés más difíciles que el propio ejercicio, o traducciones literales y torpes del español.
- Que se pierda progreso: los intentos, simulacros y lecturas ya guardados (en el dispositivo y en la cuenta) deben seguir funcionando tras el cambio.
- Errores en el vocabulario jurídico. Ante la duda, la nota de la entrada lo dice.

## 5. Enfoques considerados

**Idioma**
- **A. Reescribir los textos directamente en inglés. ELEGIDO.** Es lo más simple y no añade código.
- B. Un sistema de i18n con ficheros por idioma. Descartado: solo habrá un idioma.

**Programación del repaso**
- **A. FSRS con la librería `ts-fsrs` (MIT, gratuita). ELEGIDO por Iker.** Es el algoritmo actual de Anki y el que fija el diseño general. Es una dependencia npm del proyecto; no instala nada en el ordenador de Iker.
- B. Cajas de Leitner hechas a mano. Descartado: programan peor los repasos.

**Orden:** (1) inglés, (2) motor de Vocab con ~500 entradas, (3) más lotes hasta ~1.500 en sesiones posteriores.

## 6. Parte 1 — Inmersión en inglés

- **Interfaz:** todos los textos en código pasan a inglés; también los `aria-label`, los títulos de página y el manifiesto. Las fechas usan `en-GB`.
- **Rutas:** **[decisión de Claude]** pasan a inglés (`/read`, `/exam`, `/notes`, `/account`, `/vocab` y `/legal` se quedan igual). Las antiguas (`/leer…`, `/examen…`, `/notas`, `/cuenta`) redirigen de forma permanente a las nuevas con `redirects` en la configuración de Next. El service worker sube de versión y cachea las rutas nuevas.
- **Navegación:** Today · Read · Vocab · Legal English · Exam · Notes.
- **Contenido:** se reescriben en los JSON de `content/` los campos `explanation`/`explanations`, `theme`, `summary`, `reflection` y los textos de `READING_TYPES` / tipos de Listening. Los ids no cambian, así el progreso guardado sigue valiendo.
- **Estilo de las explicaciones:** frases cortas, B2-C1. Dicen por qué la correcta lo es y, cuando ayuda, por qué falla el distractor más tentador. Se cita el texto con comillas.
- **Comprobación:** un test recorre todo el contenido y avisa si un campo que debe estar en inglés contiene marcas típicas del español (`¿`, `¡`, `ñ`, tildes, palabras como « que »/« el »/« por »). Los campos `translation` y el equivalente en derecho español quedan excluidos.

## 7. Parte 2 — Vocab

### 7.1 Entradas (contenido)

Ficheros `content/vocab/*.json` validados con Zod y por `npm run validate:content`. Cada entrada:

| Campo | Notas |
|---|---|
| `id` | estable, p. ej. `v-legal-warranty` |
| `term` | p. ej. *warranty*, *put off*, *actually* |
| `category` | `legal`, `phrasal-verb`, `false-friend`, `collocation`, `idiom`, `linking-formal` (conectores y lenguaje formal), `general-c1` |
| `level` | B2, C1 o C2 |
| `translation` | en español |
| `definition` | en inglés |
| `examples` | 1-2 frases de ejemplo naturales; el término aparece en ellas (lo comprueba la validación) |
| `notes` | opcional, en inglés: registro, diferencias UK/US, por qué es un falso amigo |
| `legalArea` | solo jurídicas: `ma`, `contracts`, `corporate`, `finance`, `litigation-arbitration`, `insolvency`, `general` |
| `spanishLaw` | solo jurídicas, en español: equivalente aproximado en derecho español y aviso si no hay equivalencia exacta |
| `confusables` | opcional: ids de entradas que se confunden con esta, para el modo «Use» |
| `misuse` | **[decisión de Claude]** una frase escrita a mano donde el término está mal usado (sentido, colocación o registro), con una línea que explica el error. Es obligatoria en el banco: así el modo «Use» no depende de frases fabricadas, que con términos jurídicos saldrían torpes o ambiguas. |

**Primer banco (~500):** ~200 Legal English (sobre todo M&A, contratos y derecho societario, como fija el diseño general), ~90 phrasal verbs, ~60 falsos amigos (algunos jurídicos), ~50 colocaciones, ~40 idioms, ~30 conectores y lenguaje formal, ~30 C1/C2 generales. Inclinado a C1-C2. Más lotes en sesiones posteriores hasta ~1.500.

### 7.2 Mi vocabulario y estado de repaso

- Una palabra entra en **tu mazo** al pulsar «Add to vocabulary» (en la ficha del banco o en la de una expresión de una historia) o «Add all key expressions» al final de una historia. **[decisión de Claude]** El banco entero no entra solo en el mazo: así el repaso diario no te desborda con 500 palabras a la vez. En cada categoría hay además «Add 10 new» para ir metiendo palabras por tandas.
- **Expresiones de las historias [decisión de Claude]:**
  - Si el texto coincide con un término del banco (sin distinguir mayúsculas), se añade **esa entrada del banco**, guardando la historia como origen. Así no hay duplicados.
  - Si no, se crea una entrada con id `story:<storyId>:<texto>`:
    - categoría según su tipo: phrasal verb → `phrasal-verb`, idiom → `idiom`, collocation → `collocation`, false friend → `false-friend`, legal → `legal`, word → `general-c1`;
    - nivel = el de la historia;
    - ejemplo = la frase de la historia donde aparece, más el ejemplo de la ficha.
  - Como no tienen `misuse` ni `confusables`, solo llegan a Recall.
- **Palabras añadidas a mano (pedido por Iker):** un formulario «Add your own word» con:
  - término y traducción (obligatorios);
  - definición, categoría, una frase de ejemplo y notas (opcionales).

  Detalles:
  - Las entradas tienen id `mine:<uuid>`, se pueden editar y borrar, y se sincronizan con la cuenta (tabla `vocab_custom`).
  - Si llevan ejemplo llegan a Recall; si no, se quedan en Recognise.
  - Si el término ya está en el banco, el formulario lo avisa y ofrece añadir la entrada del banco.
- Estado por palabra en IndexedDB (Dexie, tabla nueva): la tarjeta FSRS, el nivel de repaso (Recognise, Recall o Use) y la fecha de alta. Cada repaso queda en un registro.
- **Sincronización con la cuenta**, igual que intentos y simulacros: tabla `vocab_card` (estado actual por palabra, gana el repaso más reciente) y `vocab_review` (registro, solo añadir). API `/api/sync/vocab`.

### 7.3 Repaso

- **FSRS** (`ts-fsrs`, parámetros por defecto, retención objetivo 0,9). Cada respuesta se califica Again / Hard / Good / Easy. En los modos con respuesta objetiva, la app propone la calificación (fallo → Again; acierto → Good) y puedes cambiarla.
- **Niveles y modos** (§7.3 del diseño general):
  - **Recognise:** tarjeta que se gira (EN→ES y ES→EN), opción múltiple, emparejar 5-6 pares.
  - **Recall:** escribir el término a partir de la traducción o la definición, y completar el hueco en una frase de ejemplo.
  - **Use:** elegir la frase donde el término está bien usado, o distinguir entre términos parecidos (`confusables`).
- **Subida de nivel automática [decisión de Claude]:**
  - Hay **una sola tarjeta FSRS por palabra**, compartida por todos los niveles. Subir o bajar de nivel no toca el calendario de FSRS.
  - Una palabra empieza en Recognise. Sube a Recall tras 2 aciertos seguidos, separados al menos 3 días reales del repaso anterior. Sube a Use tras 2 aciertos más, separados al menos 10 días.
  - Un fallo la baja un nivel.
  - Al empezar una sesión se puede elegir «Auto» (por defecto) o forzar Recognise, Recall o Use **solo para esa sesión**. No se guarda por palabra.
- **Sesión:** «Review now» toma lo pendiente (máximo 20 por sesión **[decisión de Claude]**), mezcla modos según el nivel de cada palabra y termina con un resumen. Se puede filtrar por categoría, por área jurídica o por origen (una historia concreta).
- **Señalar un error [decisión de Claude]:** se puede hacer en cualquier entrada, con un comentario opcional.
  - El aviso se guarda en la cuenta (tabla `content_report`, por la misma vía de sincronización).
  - Así Claude puede leerlo directamente de la base de datos al preparar la siguiente tanda, sin que Iker tenga que copiar nada.
  - En Vocab hay una lista «Reported» para verlos.

### 7.4 Pantallas

- **Vocab:** pendientes de hoy y botón «Review now»; lista de categorías con el número de palabras en tu mazo y en el banco; buscador por término o traducción.
- **Categoría:** lista de entradas (término, traducción, nivel, si está en tu mazo) y «Add 10 new».
- **Ficha de entrada:** todos los campos y «Add to vocabulary» / «Remove».
- **Legal English:** la misma vista, filtrada por `legal` y agrupada por área.
- **Today:** la fila de vocabulario muestra cuántas palabras tocan hoy.
- **Read:** la ficha de expresión gana «Add to vocabulary»; al final de la historia, «Add all key expressions».

## 8. Restricciones

- Coste cero: Vercel Hobby, Neon gratis, sin APIs de pago. `ts-fsrs` es MIT.
- Estilo visual aprobado (crema, serifa, verde bosque, terracota y azul tinta; patrones iOS).
- Funciona sin conexión para repasar; se sincroniza al volver la conexión.
- Ordenador primero; el móvil debe seguir funcionando.

## 9. Lo que queda al constructor

- Cómo se reparten los componentes y los ficheros.
- El aspecto exacto de cada modo de repaso, dentro del estilo aprobado.
- Cómo se eligen los distractores de opción múltiple y emparejar (misma categoría y nivel parecido).
- El orden de reescritura del contenido y el tamaño de los lotes.
