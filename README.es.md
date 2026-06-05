# Aurora

Orquestador CLI consciente del tema. Aurora dirige tu pregunta al especialista adecuado — hilos de Reddit, recetas y más temas que agregues después — cada uno con sus propias habilidades, servidores MCP y cargadores de contexto.

La extracción de canciones de Reddit sigue usando salida JSON estructurada y valida cada entrada contra el texto original del comentario para reducir alucinaciones.

![Aurora enruta Reddit, lee memoria local y pide aprobación antes de enviar email](docs/demo-approval.png)

## Índice

- [Requisitos](#requisitos)
- [Configuración](#configuración)
- [Uso](#uso)
  - [Preguntas sobre Reddit](#preguntas-sobre-reddit)
    - [Listas de canciones](#listas-de-canciones)
  - [Preguntas sobre recetas](#preguntas-sobre-recetas)
- [Pruebas](#pruebas)
- [Cómo funciona](#cómo-funciona)
  - [Tema Reddit](#tema-reddit)
  - [Tema recetas](#tema-recetas)
- [Agregar un nuevo tema](#agregar-un-nuevo-tema)
  - [1. Módulo del tema](#1-módulo-del-tema)
  - [2. Ejemplo: presupuesto personal y economía](#2-ejemplo-presupuesto-personal-y-economía)
  - [3. Temas públicos en el repositorio](#3-temas-públicos-en-el-repositorio)
- [Mantener habilidades y temas en privado](#mantener-habilidades-y-temas-en-privado)
  - [Opción A — solo habilidades privadas](#opción-a--solo-habilidades-privadas)
  - [Opción B — tema completo en `lib/topics/private/` (recomendado)](#opción-b--tema-completo-en-libtopicsprivate-recomendado)
  - [Qué queda en el repositorio](#qué-queda-en-el-repositorio)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Notas](#notas)
- [Licencia](#licencia)

## Requisitos

- [Node.js](https://nodejs.org/) 20+ (usa `--env-file` y `--test` nativos)
- Una [clave de API de OpenAI](https://platform.openai.com/api-keys)

## Configuración

Instala las dependencias:

```bash
npm install
```

Crea tu archivo de entorno a partir del ejemplo:

```bash
cp .env.example .env
```

Edita `.env` y configura tu clave de API:

```env
OPENAI_API_KEY=sk-...
```

`.env` está en `.gitignore`. No lo subas al repositorio.

## Uso

Ejecuta la CLI con cualquier pregunta:

```bash
npm start -- "<tu pregunta>"
```

El `--` es obligatorio para que npm pase los argumentos al script.

Aurora elige un tema automáticamente. Puedes forzar uno con `AURORA_TOPIC`:

```bash
AURORA_TOPIC=recipes npm start -- "¿Cómo hago un risotto?"
```

### Preguntas sobre Reddit

Incluye la URL de una publicación de Reddit en cualquier parte de tu pregunta:

```bash
npm start -- \
  "¿Qué recomienda la gente en https://www.reddit.com/r/MetalForTheMasses/comments/1tkxndl/thrashy_songs_from_nonthrash_bands/"
```

Si omites una pregunta concreta, el agente resume la publicación y destaca comentarios interesantes.

#### Listas de canciones

Si tu pregunta contiene la palabra **song** o **songs**, el tema Reddit cambia al modo de extracción de canciones e imprime JSON:

```bash
npm start -- \
  "List the songs mentioned in https://www.reddit.com/r/MetalForTheMasses/comments/1tkxndl/thrashy_songs_from_nonthrash_bands/"
```

Forma del resultado de ejemplo:

```json
{
  "songs": [
    {
      "artist": "Metal Church",
      "song": "Psycho",
      "commentIndex": 2,
      "quote": "Metal Church - Psycho"
    }
  ],
  "rejectedCount": 0
}
```

### Preguntas sobre recetas

Pregunta sobre comida, cocina o planificación de comidas:

```bash
npm start -- "Dame una receta de galletas con chispas de chocolate"
```

El tema de recetas carga sus propias instrucciones de habilidades y puede ampliarse con herramientas MCP más adelante.

## Pruebas

Ejecuta la suite completa de pruebas:

```bash
npm run test
```

Esto ejecuta:

- **Pruebas del orquestador** — enrutamiento de temas y análisis de URLs de Reddit
- **Pruebas de fetch de Reddit** — análisis de URLs y obtención de comentarios
- **Pruebas de validación de canciones** — lógica de verificación de citas
- **Prueba de integración** — extrae canciones de un hilo real de Reddit (llama a la API de OpenAI)

La prueba de integración requiere `OPENAI_API_KEY` en `.env` y puede tardar entre 10 y 30 segundos.

## Cómo funciona

1. **Enrutar** — `lib/orchestrator.js` puntúa cada tema registrado frente a tu pregunta. Las coincidencias claras se eligen de inmediato; las preguntas ambiguas recurren a un pequeño agente de enrutamiento.
2. **Cargar recursos del tema** — `lib/topic-loader.js` lee las habilidades del tema y conecta los servidores MCP declarados como herramientas del agente.
3. **Ejecutar el tema** — cada tema bajo `lib/topics/` define sus prompts, obtención de contexto y forma de salida.

### Tema Reddit

- **Obtener comentarios** — `lib/reddit-fetch.js` carga los cuerpos de comentarios mediante la API de archivo [arctic-shift](https://arctic-shift.photon-reddit.com).
- **Responder o extraer** — `lib/reddit-agent.js` construye un prompt a partir del texto de los comentarios y ejecuta un agente del OpenAI Agents SDK.
- **Validar canciones** — `lib/song-validation.js` comprueba que cada `quote` aparezca en el comentario referenciado.

### Tema recetas

- **Habilidades** — `lib/topics/recipes/skills/recipe-format.md` define cómo deben formatearse las recetas en las respuestas.
- **MCP** — `lib/topics/recipes/index.js` declara hoy una lista `mcp` vacía; agrega servidores MCP stdio o HTTP allí cuando conectes herramientas externas de recetas.

## Agregar un nuevo tema

El repositorio incluye una plantilla en `lib/topics/_template/`. Los temas públicos (como `recipes`) viven en `lib/topics/<topic-id>/` y se registran en `lib/topics/registry.js`. Para temas con contexto personal — presupuestos, cuentas, notas de salud — guarda los archivos reales en `lib/topics/private/` (en `.gitignore`) y regístralos de forma local (ver [Mantener habilidades y temas en privado](#mantener-habilidades-y-temas-en-privado)).

### 1. Módulo del tema

Cada tema es una carpeta con al menos:

- `index.js` — definición del tema (`id`, `name`, `description`, `matchQuery`, `skills`, `mcp`, `run`)
- `agent.js` — construye el agente de OpenAI (opcional pero habitual)
- `skills/*.md` — instrucciones en markdown que se cargan en el prompt

Copia la plantilla:

```bash
cp -R lib/topics/_template lib/topics/private/personal-finance
```

Edita `lib/topics/private/personal-finance/index.js`: configura `id`, `name`, `description` y la puntuación por palabras clave en `matchQuery`. Apunta `skills` a tus archivos markdown en la misma carpeta.

Registra sin subir código privado:

```bash
cp lib/topics/registry.local.example.js lib/topics/registry.local.js
```

Luego en `lib/topics/registry.local.js`:

```js
import { personalFinanceTopic } from './private/personal-finance/index.js';

export const localTopics = [personalFinanceTopic];
```

(`registry.local.js` está en `.gitignore`; solo `registry.local.example.js` se versiona.)

### 2. Ejemplo: presupuesto personal y economía

Tras copiar la plantilla a `lib/topics/private/personal-finance/`, ajusta el enrutamiento y las habilidades.

**`matchQuery`** — sube la puntuación cuando la pregunta suene a finanzas personales:

```js
matchQuery(query) {
  let score = 0;

  if (
    /\b(budget|budgets|savings|expense|expenses|income|debt|mortgage|rent|invest|investment|401k|ira|tax|taxes|paycheck|net worth|emergency fund)\b/i.test(
      query,
    )
  ) {
    score += 0.85;
  }

  if (/\bhow (?:much|do i) (?:save|spend|allocate)\b/i.test(query)) {
    score += 0.7;
  }

  return Math.min(score, 1);
},
```

**`skills/personal-context.md`** (en `.gitignore` junto con `private/`) — tus cifras, categorías y metas:

```markdown
- Ingreso neto mensual: …
- Gastos fijos: alquiler, servicios, …
- Meta de ahorro: …
- Preferir respuestas en USD; redondear a dólares enteros salvo que pida otra cosa.
```

Referéncialo desde `index.js`:

```js
skills: [join(__dirname, 'skills', 'personal-context.md')],
```

**Ejecución:**

```bash
AURORA_TOPIC=personal-finance npm start -- "¿Cuánto debería destinar al ahorro este mes?"
```

O pregunta en lenguaje natural; si el enrutamiento es claro, Aurora elige el tema sin `AURORA_TOPIC`.

### 3. Temas públicos en el repositorio

Para un tema que todos puedan usar (sin datos privados):

1. Copia `lib/topics/_template/` a `lib/topics/<topic-id>/`.
2. Implementa `matchQuery`, `run` y las habilidades.
3. Importa y añade el tema en `lib/topics/registry.js` (igual que `recipes` y `reddit`).

Campos del objeto tema:

| Campo | Uso |
| --- | --- |
| `id`, `name`, `description` | Enrutamiento y errores de la CLI |
| `matchQuery(query)` | Puntuación de `0` a `1`; gana la coincidencia clara más alta |
| `skills` | Rutas string, `{ name, path }` u objetos inline `{ name, content }` |
| `mcp` | Configuración opcional de servidores MCP para `topic-loader.js` |
| `run(query, options)` | Usa `options.skills` y `options.mcpTools` del orquestador |

## Mantener habilidades y temas en privado

Algunos temas llevan contexto sensible (salario, deudas, estructura de cuentas, notas médicas). Aurora no necesita un “modo privado” aparte: mantén esos archivos fuera de git y cárgalos por ruta.

### Opción A — solo habilidades privadas

Mantén el código del tema público (o en `private/`) pero guarda el markdown personal fuera del repositorio o en una ruta en `.gitignore`:

```js
import { homedir } from 'node:os';
import { join } from 'node:path';

skills: [
  join(__dirname, 'skills', 'public-format.md'),
  join(homedir(), '.aurora', 'skills', 'personal-budget.md'),
],
```

Solo sube instrucciones genéricas (formato, tono, avisos legales). No subas `~/.aurora/` ni archivos bajo `lib/topics/private/`.

### Opción B — tema completo en `lib/topics/private/` (recomendado)

Coloca el tema entero — `index.js`, `agent.js` y todas las skills — en `lib/topics/private/<topic-id>/`. Ese directorio está **en `.gitignore` por defecto**. El repositorio conserva `lib/topics/_template/` como única plantilla para copiar; tus temas reales quedan en tu máquina.

Flujo:

1. `cp -R lib/topics/_template lib/topics/private/<topic-id>`
2. Rellena las skills con tu contexto personal.
3. Registra en `lib/topics/registry.local.js` (copia desde `registry.local.example.js`).

Puedes tener varios temas privados en el mismo árbol; solo la plantilla y los temas públicos (`reddit`, `recipes`, …) se publican en GitHub.

### Qué queda en el repositorio

| Ruta | ¿Se sube? |
| --- | --- |
| `lib/topics/_template/` | Sí — plantilla para copiar |
| `lib/topics/recipes/`, `lib/topics/reddit/` | Sí — temas compartidos |
| `lib/topics/private/` | No — tus temas y skills |
| `lib/topics/registry.local.js` | No — registro local de temas |
| `lib/topics/registry.local.example.js` | Sí — muestra el patrón de registro |

## Estructura del proyecto

```
aurora/
├── index.js                      # Punto de entrada de la CLI
├── lib/
│   ├── orchestrator.js           # Enrutamiento y ejecución de temas
│   ├── topic-loader.js           # Carga de habilidades + MCP
│   ├── reddit-agent.js           # Configuración del agente Reddit y extracción de canciones
│   ├── reddit-fetch.js           # Obtención y formato de comentarios de Reddit
│   ├── song-validation.js        # Verificación de citas contra el texto del comentario
│   └── topics/
│       ├── registry.js               # Temas públicos + localTopics opcional
│       ├── registry.local.example.js # Copiar a registry.local.js (gitignored)
│       ├── _template/                # Plantilla para nuevos temas (versionada)
│       ├── private/                  # Tus temas (gitignored; no en el clone)
│       ├── reddit/
│       │   └── index.js
│       └── recipes/
│           ├── index.js
│           ├── agent.js
│           └── skills/
│               └── recipe-format.md
└── test/
    ├── orchestrator.test.js
    ├── reddit.test.js
    ├── reddit-fetch.test.js
    └── song-validation.test.js
```

## Notas

- **Costos de API** — las pruebas y las llamadas de la CLI usan la API de OpenAI e implican cargos por uso.
- **Cobertura de comentarios** — el fetcher pagina comentarios pero puede no recuperar todas las respuestas en hilos muy grandes.
- **Retraso del archivo** — arctic-shift es un archivo de terceros; las publicaciones muy recientes pueden tener datos de comentarios incompletos.
- **Solo publicaciones públicas** — subreddits privados o en cuarentena no están soportados.

## Licencia

ISC
