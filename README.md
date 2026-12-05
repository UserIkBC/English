# English

App personal para mejorar el inglés y preparar Linguaskill (objetivo C1).
Funciona en iPhone y ordenador, se instala como app y sirve sin conexión.

## Qué incluye (fase 1)

- **Examen → Reading:** las 9 partes de Linguaskill Reading, con corrección y explicaciones en español.
- Progreso guardado en el propio dispositivo.

Próximas fases: lecturas, vocabulario (incluido inglés jurídico), Listening, simulacros, temas de Speaking y cuaderno.

## Instalar en el iPhone

1. Abre la dirección de la app en **Safari**.
2. Pulsa **Compartir** → **Añadir a pantalla de inicio**.

## Para desarrollo

```powershell
npm install
npm run dev               # servidor local en http://localhost:3000
npm test                  # pruebas
npx playwright test       # pruebas en navegador
npm run validate:content  # comprueba el banco de ejercicios
```

El contenido está en `content/reading/*.json`. Cada vez que se sube un cambio a la rama `main`, Vercel publica la nueva versión automáticamente.
