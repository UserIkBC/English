# Fase 1b: diseño de escritorio — plan

> Ejecución: superpowers:executing-plans (en línea). Diseño aprobado por el usuario el 2026-12-05 (maqueta "english_app_desktop_redesign").

**Objetivo:** que la app se vea como la maqueta aprobada en el ordenador: barra lateral, pantalla Hoy con portada y tarjetas, Examen en tarjetas y ejercicio a dos columnas. El móvil sigue funcionando (barra inferior).

**Spec:** docs/2026-12-05-app-ingles-design.md §6–7 + maqueta de escritorio aprobada.

## Restricciones globales
- Coste cero; sin dependencias nuevas.
- Paleta: fondo #FAF8F5, verde #2F5D50, terracota #B5552E, azul #2C4A73, serif "New York"/Georgia.
- Tema claro por defecto; el oscuro solo con `data-theme="dark"` en `<html>` (el ajuste llegará con la cuenta).
- Nada inventado: lo que aún no existe (historias, repaso, nota estimada) se muestra como "Próximamente" con el mismo aspecto.
- Escritorio ≥ 900px: barra lateral de 232px. Por debajo: barra inferior.

## Review Focus
1. Ventana entre 900 y 1000px: la barra lateral no debe tapar el contenido.
2. Móvil 375px: la barra inferior con 6 secciones no debe desbordar ni tapar "Comprobar".
3. Ejercicios cuyo texto lleva los huecos dentro (huecos abiertos, párrafos que faltan): deben seguir siendo usables a dos columnas.
4. Racha: días sin actividad hoy pero con actividad ayer siguen contando; zona horaria local.
5. Modo sin conexión: la nueva ruta /legal debe estar precargada.

## Tareas

### Task 1: Navegación y tema
- Crear `src/components/AppNav.tsx` (+ `.module.css`) que sustituye a TabBar: marca "English" (solo escritorio) y 6 enlaces: Hoy `/`, Leer `/leer`, Vocabulario `/vocab`, Legal English `/legal`, Examen `/examen`, Notas `/notas`. Cada enlace lleva `aria-label` con el nombre completo y en móvil muestra una etiqueta corta (Vocab, Legal).
- Test `AppNav.test.tsx`: nombres accesibles en orden; `aria-current` en la ruta; Hoy solo en la raíz.
- `tokens.css`: modo oscuro solo bajo `:root[data-theme="dark"]`; `color-scheme: light`.
- `globals.css`: a partir de 900px `body { padding-left: 232px }` y `main.page` con `max-width: 1040px` y sin hueco inferior para la barra.
- `src/app/legal/page.tsx` con ComingSoon. `public/sw.js`: VERSION v3 y `/legal` en SHELL.

### Task 2: Pantalla Hoy
- `src/progress/summary.ts`: `currentStreak(times: number[], now: Date): number` (días locales consecutivos que terminan hoy o ayer) y `readingSummary(attempts): { done: number; accuracy: number | null }`.
- Tests en `summary.test.ts`: racha 0 sin intentos; 3 días seguidos terminando ayer → 3; hueco de un día corta; varios intentos el mismo día cuentan 1; resumen con aciertos 7/10 → 70.
- `src/components/LighthouseCover.tsx` (SVG de la maqueta), `src/home/TodayHeader.tsx` (fecha, saludo según la hora, racha), `src/home/ExamCard.tsx` (porcentaje de aciertos de Reading y barra), y `page.tsx` con la rejilla 1.5fr / 1fr.

### Task 3: Examen y ejercicio
- `ReadingTypeList` en rejilla de tarjetas (nombre, nº de ejercicios, % de acierto, barra de progreso).
- `ReadingRenderer`: todas las variantes envuelven su contenido en `<div data-layout="split">` con `data-pane="passage"` (texto) y `data-pane="answers"` (preguntas, opciones y correcciones). Desde 1000px se muestran a dos columnas y el texto queda fijo al desplazarse.
- Test unitario: para r-mc-5 el texto está en el panel `passage` y las opciones en `answers`.
- e2e `desktop.spec.ts` (1280×800): la barra lateral es visible con "Legal English"; en un ejercicio r-mc-5 el panel del texto está a la izquierda del de respuestas.

### Task 4: Verificación y publicación
- `npm test`, `npx tsc --noEmit`, `npx playwright test`, capturas a 1280 y 375.
- Commit y `git push` (Vercel publica solo).
