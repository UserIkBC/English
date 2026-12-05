# App para aprender inglés — Documento de diseño

Fecha: 5 de diciembre de 2026
Estado: **aprobado por el usuario** (versión "coste cero", publicación vía GitHub)

> Convención: lo que el usuario ha decidido aparece como decisión. Lo que he decidido yo (Claude) va marcado como **[propuesta de Claude]**: se puede corregir.

---

## 1. Propósito y porqué

Es una app personal, para un solo usuario (Iker), con dos objetivos:

1. **Mejorar el inglés en general** para la vida diaria y el trabajo. Iker va a ejercer como **abogado mercantil**, así que el inglés jurídico-mercantil es prioritario.
2. **Aprobar Linguaskill (General) con C1 o más**, es decir, **180 puntos o más** en la Cambridge English Scale (C1 = 180-199; C2 = 200-210; B2 = 160-179).

Nivel actual: **B2 aproximado**.

**Fecha del examen:** dentro de unos **3-4 meses** (≈ marzo-abril de 2027). El usuario insiste en que **es muy importante**. Por eso la parte de examen tiene prioridad en el orden de construcción (§9).

Listening general y speaking los practica fuera de la app, con podcasts, series y vídeos. La app se centra en **leer, enriquecer el léxico y prepararse para el examen**.

## 2. Objetivos

- **Textos:** muchas historias de unos 10 minutos de lectura, interesantes y **con un mensaje de fondo**, escritas en **inglés nativo real, sin adaptar ni simplificar**. La dificultad no se ajusta al nivel del usuario.
- **Vocabulario:** mucho y variado, incluidos phrasal verbs, falsos amigos, colocaciones y expresiones idiomáticas. Tendrá una **sección específica de inglés jurídico mercantil**. Se podrá repasar **de distintas formas y con distintos niveles de dificultad**.
- **Preparación de Linguaskill:**
  - **muchísimos** ejercicios de los 9 tipos de Reading y los 6 de Listening;
  - **simulacros de examen** completos;
  - un apartado de **Speaking** que **no** graba al usuario: es un banco de temas y preguntas que podrían salir.
- **Cuaderno personal.**
- **Contenido:** un **banco grande ya creado** desde el principio. Para tener contenido nuevo, Iker pide a Claude **nuevas tandas** (ver §9).
- **Uso en iPhone y en ordenador**, con el mismo progreso en ambos.
- **Diseño cuidado y muy personalizable** (ver §6).

## 3. Fuera del alcance (no-objetivos)

- **Writing:** "de momento nada". No hay corrección de emails ni essays.
- **Grabarse hablando** o recibir correcciones de pronunciación.
- **Listening como práctica general:** el audio solo existe para los ejercicios de Listening del examen.
- **Textos adaptados al nivel** o dificultad que se ajusta sola en las historias.
- **Generación con IA dentro de la app** (un botón de "generar más"): requeriría una API de pago. Lo sustituyen las tandas nuevas que crea Claude bajo petición y los simulacros que se montan solos a partir del banco.
- **Varios usuarios**, funciones sociales, publicar en la App Store o app nativa de iOS.
- **Linguaskill Business:** solo se prepara la versión General.

## 4. Anti-objetivos (fracasaría aunque funcionara)

- **Que parezca infantil**, con colores pastel chillones, mascotas o gamificación ruidosa. El usuario rechazó explícitamente ese estilo.
- **Que los ejercicios no se parezcan al examen real**, en formato, número de ítems u opciones. Si no son fieles, no preparan.
- **Errores en el inglés jurídico**, como traducciones incorrectas o falsos amigos mal explicados. Para un abogado, un término mal aprendido es peor que no aprenderlo.
- **Que el contenido se agote o se repita pronto.** El usuario insistió en "MUCHOS" ejercicios.
- **Que el progreso no coincida** entre el iPhone y el ordenador.
- **Que cueste dinero**, aunque sea un euro (ver §5).

## 5. Restricciones

- **Coste cero, requisito firme del usuario:** "no quiero gastarme ni un euro".
  - Solo se usan servicios gratuitos que **no pidan tarjeta**.
  - Nada de APIs de pago: ni IA, ni voz, ni imágenes.
  - Hay que diseñar dentro de los límites de los planes gratuitos, con margen.
  - Si un servicio dejara de ser gratis, la app debe poder seguir funcionando, al menos en modo local, y los datos deben poder exportarse.
- El usuario trabaja en **Windows** y usa un **iPhone**. No tiene Mac, así que una app nativa de iOS no es viable.
- En iPhone se usará como **app web instalada en la pantalla de inicio** (PWA) en Safari. Eso implica los límites de iOS: sin widgets en la pantalla de inicio, almacenamiento local limitado y reproducción de audio que necesita un gesto del usuario.
- **Formato del examen:** se toma como referencia el formato oficial vigente en diciembre de 2026 (ver §8). Si Cambridge lo cambia, la estructura de ejercicios debe poder actualizarse sin rehacer la app.

## 6. Diseño visual (decidido con el usuario)

Dirección elegida: **"seria pero acogedora"**, con el **estilo de las apps de Apple**. Se descartaron, por este orden, cuatro direcciones (editorial, minimal oscuro, despacho y suave) y tres variantes Apple "puras" (nativo sobrio, tarjetas de color y modo oscuro). La dirección aprobada combina:

- **Base cálida:** blanco roto (≈ `#FAF8F5`) en vez de blanco puro; texto casi negro (≈ `#1D1B18`).
- **Tipografía:** títulos y texto de lectura en serifa (**New York** de Apple, con Georgia como alternativa); interfaz en la letra del sistema (**SF Pro**).
- **Lo visual viene de ilustraciones:** cada historia tiene una **portada ilustrada**, como un libro, en un estilo consistente: plano, elegante y nada infantil.
- **Pocos colores, apagados:** verde bosque (≈ `#2F5D50`, acento principal), terracota (≈ `#B5552E`) y azul tinta (≈ `#2C4A73`). Nada de pastel.
- **Patrones iOS:** títulos grandes, listas agrupadas en bloques redondeados, barra de pestañas inferior, separadores finos y modo oscuro automático.
- **Barra de pestañas:** Hoy · Leer · Vocab · Examen · Notas.

**Pantallas de referencia aprobadas:**
- **Hoy:** saludo, racha, portada de la historia del día, y una lista con repaso de vocabulario, Legal English y Linguaskill (nota estimada / objetivo).
- **Lectura:** barra de progreso por páginas y texto en serifa. Al tocar una palabra o expresión aparece una ficha (definición, tipo —p. ej. *phrasal verb*—, ejemplo) con los botones "Añadir al vocabulario" y "Al cuaderno". Las palabras clave ya marcadas aparecen subrayadas.

**Personalización** (el usuario la quiere "muy personalizable"). **[propuesta de Claude]**:
- tema claro, oscuro o automático;
- color de acento (entre una paleta curada de tonos apagados);
- tipo y tamaño de letra de lectura, e interlineado;
- qué secciones aparecen en "Hoy" y en qué orden;
- objetivo diario (minutos o tareas);
- acento preferido de las voces de Listening (británico, americano o mezcla).

## 7. Estructura de la app

### 7.1 Hoy (inicio)
Resumen del día: racha, objetivo diario, historia del día, repasos pendientes, término jurídico del día y acceso al último simulacro y a la nota estimada.

### 7.2 Leer (historias)
- **Banco inicial: ~40 historias** de unos 10 minutos (≈ 1.800-2.200 palabras), **en inglés nativo sin adaptar**. Son originales, cada una con un **mensaje de fondo** y temas variados. Algunas tendrán ambientación profesional o jurídica, sin que dominen.
- Cada historia incluye una portada ilustrada, un resumen de una línea, la duración y de **10 a 20 expresiones clave marcadas**, cada una con definición, traducción y tipo (phrasal verb, idiom, colocación, falso amigo…).
- **Cualquier palabra** del texto se puede tocar para ver su significado, no solo las marcadas. **[propuesta de Claude]** El orden de búsqueda es:
  1. el glosario de la historia;
  2. el banco de vocabulario;
  3. un **diccionario libre integrado en la app** (datos abiertos, p. ej. WordNet para las definiciones en inglés y un diccionario bilingüe abierto para la traducción).

  No hay llamadas a servicios de pago.
- Al terminar: unas preguntas opcionales de comprensión, una reflexión sobre el mensaje y "añadir todas las expresiones clave al vocabulario".

### 7.3 Vocab
- **Banco inicial: ~1.500 entradas**, de las que **~500 son de inglés jurídico mercantil**.
- **Categorías:** general avanzado (C1), phrasal verbs, falsos amigos, colocaciones, idioms, conectores y lenguaje formal, y **Legal English**.
- **Legal English: prioridades decididas por el usuario.**
  - **Prioridad principal:** fusiones y adquisiciones (M&A), contratos mercantiles y derecho societario. Ahí se concentra la mayor parte de las ~500 entradas.
  - **En menor medida:** financiación, litigación y arbitraje, insolvencia y falsos amigos jurídicos.
  - **Sistema de referencia:** derecho inglés y práctica internacional, que es el estándar de los despachos mercantiles. Se señalan las variantes de EE. UU. cuando difieren (p. ej. *articles of association* / *bylaws*), y los equivalentes se dan siempre respecto al derecho español.
- **Cada entrada lleva:** término, categoría, traducción al español, definición en inglés, 1-2 frases de ejemplo reales, notas (registro, falso amigo, diferencias UK/US) y, en el caso de las jurídicas, el equivalente aproximado en derecho español con un aviso cuando no hay equivalencia exacta.
- **Fuentes de palabras:** el banco, las historias ("añadir al vocabulario") y las añadidas a mano.
- **Repetición espaciada** **[propuesta de Claude]** con el algoritmo FSRS: cada palabra vuelve cuando estás a punto de olvidarla.
- **Formas de repaso:**
  1. tarjetas que se giran (EN→ES y ES→EN);
  2. opción múltiple;
  3. escribir la palabra a partir de la traducción o la definición;
  4. completar el hueco en una frase real;
  5. emparejar (5-6 pares);
  6. usar en contexto: elegir la frase donde el término está bien usado.
- **Niveles de dificultad del repaso:**
  - **Reconocer:** tarjetas, opción múltiple y emparejar.
  - **Recordar:** escribir la palabra y completar huecos.
  - **Usar:** contexto y distinguir matices entre términos parecidos.
  El usuario puede elegir el nivel, o dejar que la app suba de nivel cada palabra según la vaya dominando.
- Repaso filtrable por categoría (p. ej. "solo Legal English"), por origen (p. ej. "palabras de la historia X") o por todo lo pendiente.

### 7.4 Examen (Linguaskill General)
- **Práctica por tipo de tarea:** los 9 de Reading y los 6 de Listening (§8), cada uno con explicación del formato, consejos y la corrección explicada de cada respuesta.
- **Niveles de dificultad por ejercicio:** B1, B2, C1 y C2. Como el examen real es adaptativo, la práctica cubre todo el rango, con peso en B2-C1.
- **Simulacros:**
  - Reading y Listening completos, con tiempo (≈ 40 min cada módulo, máximo 59).
  - **[propuesta de Claude]** Se **montan solos a partir del banco de ítems**, así que cada simulacro es distinto: no hay un número fijo.
  - Imitan la adaptatividad: la dificultad del siguiente ítem sube o baja según aciertes.
  - Se priorizan los ítems que aún no has visto.
  - Al final dan una **nota orientativa en la Cambridge English Scale** y la banda CEFR, con un aviso claro de que es una estimación y no la nota oficial.
  - Hay además una **reserva de ítems** (≈ 15 % del banco) que solo aparece en simulacros, para que la nota no se infle por haber visto antes las preguntas.
- **Speaking (solo temas):** banco de **~80 temas** organizado por las partes del examen. Para cada tema hay preguntas de ejemplo, ideas para desarrollarlo, vocabulario y expresiones útiles, y un esquema de respuesta modelo. Sin grabación.
- **Progreso del examen:** nota estimada en el tiempo, aciertos por tipo de tarea y tipos más flojos ("practica esto").

### 7.5 Notas (cuaderno personal)
**[propuesta de Claude]**, ya que el usuario no detalló esta sección:
- Notas libres con título, texto con formato básico y etiquetas.
- Se pueden enlazar a palabras, historias o ejercicios: "Al cuaderno" desde cualquier ficha.
- Buscador.
- Una nota se puede convertir en entrada de vocabulario.

### 7.6 Ajustes y datos
- Personalización (§6).
- **Exportar e importar todos los datos** a un archivo, como copia de seguridad y salvaguarda del coste cero (§5).

## 8. Formato de Linguaskill (General) de referencia

Fuente: páginas oficiales de Cambridge English, consultadas el 5-12-2026.

**Reading** (adaptativo, ≈ 40 min, máximo 59, número de preguntas variable):
1. **Una pregunta, opción múltiple:** aviso, etiqueta, mensaje o email; elegir la frase más cercana en significado (3 opciones).
2. **Una pregunta, hueco con opciones:** una frase con un hueco (3-4 opciones).
3. **Cinco preguntas, huecos con opciones:** texto con 5 huecos (3-4 opciones cada uno).
4. **Cinco preguntas, huecos abiertos:** texto corto con 5 huecos; se escribe la palabra.
5. **Cinco preguntas, opción múltiple:** texto largo; las preguntas siguen el orden del texto.
6. **Dos preguntas, opción múltiple:** texto con 2 preguntas en orden.
7. **Párrafos que faltan:** 5 secciones eliminadas; se eligen entre 6 párrafos.
8. **Frases que faltan:** 5 frases eliminadas; se eligen entre 8.
9. **Emparejar entre textos:** 4 textos; emparejar información con enunciados.

**Listening** (adaptativo, ≈ 40 min, máximo 59):
1. **Una pregunta, opción múltiple:** audio corto (3 opciones).
2. **Cinco preguntas, opción múltiple:** audio largo, preguntas en orden.
3. **Dos preguntas, opción múltiple:** audio con 2 preguntas en orden.
4. **Completar frases:** un hablante, 5 frases, máximo 3 palabras por hueco.
5. **Emparejamiento simple:** 5 monólogos, una pregunta cada uno con 8 opciones.
6. **Emparejamiento doble:** 3 monólogos, 2 preguntas cada uno con 5 opciones (6 ítems).

**Speaking** (16 min; solo se usa para el banco de temas):
- Calentamiento: 3 preguntas, no puntúa.
- Parte 1: presentación de 1 minuto sobre un tema con 3 puntos.
- Parte 2.1: resumen en 40 s de un audio de reunión o tutoría con 4 puntos clave.
- Parte 2.2: 3 preguntas de debate sobre el mismo tema.
- Parte 3: recomendación a partir de un mensaje con requisitos e información adicional.
- Parte 4: presentar argumentos a favor y en contra de una afirmación y concluir.
- Temas oficiales (General): estudios y trabajo, planes de futuro, viajes, tecnología.

**Escala:** B1 140-159 · B2 160-179 · **C1 180-199** · C2 200-210.

## 9. Contenido inicial y cómo se produce

| Bloque | Cantidad inicial |
|---|---|
| Historias | ~40 |
| Vocabulario | ~1.500 (~500 jurídico) |
| Ejercicios de Reading | ~600 (repartidos entre los 9 tipos y los niveles B1-C2) |
| Ejercicios de Listening | ~300 (repartidos entre los 6 tipos), con audio |
| Simulacros | ilimitados, montados a partir del banco (§7.4) |
| Temas de Speaking | ~80 |

- **Quién lo crea (coste cero):** Claude escribe el banco **directamente en sesiones de trabajo como esta**, que ya están incluidas en la suscripción de Iker a Claude. No se usa ninguna API de pago.
- **Entrega por tandas,** para que la app sea usable pronto:
  - **Tanda 1:** app completa con una muestra de cada bloque (≈ 10 historias, 400 palabras, 15-20 ejercicios por tipo).
  - Como el examen está a 3-4 meses, **el contenido de examen se completa primero**: todos los ejercicios de Reading y Listening deberían estar listos en las primeras semanas. Historias y vocabulario general avanzan en paralelo y a menor ritmo.
  - **Tandas posteriores, cuando Iker las pida:** más historias, más ejercicios, temas concretos ("historias sobre X", "más ejercicios del tipo 7"…). Sustituyen al "generar con IA" dentro de la app.
- **Proceso de calidad [propuesta de Claude]:** todo el contenido pasa por tres pasos. Solo entra en la app lo que pasa los tres.
  1. Redacción por lotes.
  2. Validación automática contra el esquema del tipo de ejercicio.
  3. Revisión por Claude, ítem a ítem en el caso del jurídico.
- **Calidad:**
  - Cada ejercicio se revisa contra el formato de §8: número de ítems, número de opciones y una sola respuesta correcta inequívoca.
  - El vocabulario jurídico se revisa con especial cuidado; ante la duda, la nota lo dice.
  - **Revisión humana ligera:** cada entrada y cada ejercicio tienen un botón "señalar error". Lo señalado queda en una lista para corregirlo en la siguiente tanda. Como Iker es abogado, puede ir validando el vocabulario jurídico mientras lo estudia.
- **Audio de Listening (gratis) [propuesta de Claude]:**
  - Se genera **en el ordenador de Iker con un motor de voz de código abierto y gratuito** (p. ej. Kokoro o Piper). Tiene voces neuronales de buena calidad con acentos británico y americano, y varias voces para diálogos y monólogos.
  - Se genera una vez, se comprime (≈ 32 kbps) y se sirve como archivo estático de la app.
  - Si falta un audio, la app usa la voz del propio iPhone u ordenador como respaldo.
  - El constructor elige el motor concreto por calidad; la condición es que sea gratuito y funcione en local.
- **Ilustraciones de portada (gratis) [propuesta de Claude]:** las dibuja Claude como **ilustraciones vectoriales (SVG)** en un estilo plano y elegante, fijado por una guía de estilo (paleta de §6, formas simples, sin personajes caricaturescos), como el boceto aprobado del faro. Pesan poco y se ven nítidas en cualquier pantalla.

## 10. Enfoques considerados

1. **App web instalable (PWA) con cuenta y sincronización. ELEGIDO por el usuario.** Funciona en el navegador del ordenador y se instala en la pantalla de inicio del iPhone. El progreso se sincroniza vía servidor. No necesita Mac ni App Store, se actualiza al momento y cabe en planes gratuitos. Pierde algunos detalles nativos (widgets, ciertas animaciones).
2. **App nativa de iOS más una web aparte.** Es la experiencia más "Apple", pero requiere un Mac y una cuenta de desarrollador de Apple (99 $/año) y obliga a mantener dos apps. Descartada: no es viable desde Windows y tiene coste.
3. **App web sin cuenta, con todo guardado en local.** Es la más simple, pero el iPhone y el ordenador no compartirían progreso. Descartada porque choca con usarla en ambos.

## 11. Decisiones técnicas

Todas son **[propuesta de Claude]**: el usuario delegó el "cómo". Todas cumplen el coste cero.

- **Framework:** Next.js (App Router), configurada como PWA (manifest, iconos, pantalla completa en iOS, modo standalone).
- **Código y publicación (decisión del usuario: GitHub):**
  - El código vive en un **repositorio de GitHub** del usuario, privado y gratuito.
  - **[propuesta de Claude]** El repositorio se conecta a Vercel (plan **Hobby**: gratuito, sin tarjeta y permitido para uso personal no comercial). Cada cambio subido a GitHub publica la app automáticamente en una dirección gratuita `*.vercel.app`.
  - Alternativa descartada: GitHub Pages. Solo sirve páginas estáticas y obligaría a sincronizar los datos directamente desde el navegador.
- **Datos del usuario:**
  - Se guardan en una base de datos Postgres gestionada, en **plan gratuito sin tarjeta** (p. ej. Neon o Supabase), para la sincronización: progreso, repasos FSRS, notas, resultados y ajustes. Los datos de un solo usuario caben de sobra.
  - La app funciona **primero en local**: guarda en el dispositivo y sincroniza cuando hay red. Si hay conflicto, gana la última escritura por elemento. Así sigue funcionando sin conexión y aunque el servicio de base de datos fallara.
- **Acceso:** un solo usuario, protegido con **passkey (Face ID / huella)** o contraseña. No requiere servicios de email de pago.
- **Contenido del banco:** guardado como archivos de datos versionados en el repositorio (JSON/Markdown). Así se revisa, se amplía por tandas y se valida automáticamente contra el esquema de cada tipo de ejercicio. Se sirve como estático.
- **Audio e imágenes:** archivos estáticos dentro de la propia app (audio comprimido y SVG). No se usa almacenamiento de pago. Si el volumen de audio llegara a acercarse a los límites del plan gratuito, se cargaría en el iPhone bajo demanda y se guardaría en caché.
- **Diccionario integrado:** datos abiertos empaquetados con la app; se cargan bajo demanda.
- **Sin IA en tiempo de ejecución.**

## 12. Lo que queda para el constructor

- El esquema exacto de la base de datos y la estructura de carpetas.
- Las librerías concretas: FSRS, componentes, animaciones y fuente de datos del diccionario abierto (respetando su licencia).
- El motor de voz local concreto, dentro de las condiciones de §9.
- El algoritmo exacto de la adaptatividad de los simulacros y de la conversión a la nota de Cambridge, siempre que se presente como **orientativa**.
- Los detalles de microinteracción y animación, dentro del estilo de §6.
