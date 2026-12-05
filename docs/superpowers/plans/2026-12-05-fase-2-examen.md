# Fase 2: examen — plan

> Ejecución en línea (superpowers:executing-plans). Spec: docs/2026-12-05-app-ingles-design.md §7.4, §8, §9.

**Objetivo:** que la preparación de Linguaskill esté completa cuanto antes (el examen es en 3-4 meses): banco de Reading amplio, simulacros con nota orientativa, Listening con audio y temas de Speaking.

## Restricciones globales
- Coste cero. Sin IA en tiempo de ejecución.
- Cada ítem: formato de §8, una sola respuesta correcta inequívoca, explicación en español.
- Inglés nativo sin adaptar; temas variados (trabajo, ciencia, sociedad, negocio, derecho mercantil a menudo).
- Niveles B1-C2. Tanda 1: ≈ 15 % B1, 35 % B2, 35 % C1, 15 % C2. Desde la tanda 2, más peso arriba a petición del usuario (quiere quedar más cerca de C2 que de B2): ≈ 10 % B1, 25 % B2, 40 % C1, 25 % C2.
- ≈ 15 % de cada tipo marcado `reserved: true` (solo simulacros).
- Todo pasa `npm run validate:content` y una relectura ítem a ítem antes de entrar.

## Entregas

### 2.1 Reading, tanda 1 (esta sesión)
- Llevar los 9 tipos de 3 a 15 ítems (+108), con la distribución de niveles y 2 reservados por tipo.
- Test de banco: cada tipo tiene ≥ 15 ítems, ≥ 1 por nivel B1-C2 y ≥ 2 reservados; ids únicos.

### 2.2 Simulacro de Reading
- `/examen/simulacro/reading`: 40 min, adaptativo (sube/baja nivel según aciertos), prioriza no vistos, usa reservados.
- Nota orientativa en la Cambridge English Scale (B1 140-159 · B2 160-179 · C1 180-199 · C2 200-210) con aviso de que es una estimación.
- Resultado guardado y sincronizado; la tarjeta de Hoy pasa a mostrar la última nota estimada.

### 2.3 Listening
- Esquema y renderers de los 6 tipos; reproductor (pausa, repetir 2 veces como en el examen).
- Audio con motor de voz local gratuito (Kokoro): requiere instalar Python + Kokoro en el ordenador del usuario → pedir permiso antes.
- 10 ítems por tipo en la primera tanda; simulacro de Listening.

### 2.4 Speaking
- Banco de temas por partes del examen (~40 en la primera tanda), con preguntas, ideas, vocabulario y esquema de respuesta.

### Tandas siguientes
- Reading hasta ~600 y Listening hasta ~300 por tandas.
