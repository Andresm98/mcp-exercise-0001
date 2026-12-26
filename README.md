# mcp-exercise-0001

React, TypeScript estricto y Vite. El ejemplo, una lista de tareas, enseña dónde va cada cosa: sustitúyelo por lo tuyo.

```
npm ci
npm run dev
```

Requiere Node 26. Antes de subir un cambio: `npm run lint && npm test && npm run build`. La CI ejecuta lo mismo.

## Estructura

```
src/
  app/               Página, estilos y unión de las funcionalidades
  funcionalidades/   Una carpeta por función, con todo lo suyo
    tareas/
      index.ts           Lo único que se puede usar desde fuera
      modelo.ts          Reglas y tipos. Sin pantalla ni almacenamiento
      useTareas.ts       Estado: un hook
      ListaTareas.tsx    Lo que se ve
  compartido/        Lo que usan varias funcionalidades
```

El linter comprueba los límites:

- Una funcionalidad se usa solo por su `index.ts`: `@/funcionalidades/tareas`.
- `compartido` no conoce las funcionalidades, y ellas no conocen `app`.

Dentro de una carpeta se importa con `./`; entre carpetas, con `@/`.

## Añadir una funcionalidad

1. Crea `src/funcionalidades/<nombre>/` con las reglas en `modelo.ts` y sus pruebas al lado.
2. Lleva el estado a un hook `use<Nombre>` y deja el componente solo con la pantalla.
3. Exporta lo necesario en `index.ts` y úsalo desde `app`.

Mueve algo a `compartido` cuando lo use una segunda funcionalidad, no antes.

## Lanzamientos

Cada PR fusionado en `main` pone en marcha `Lanzamiento`, en la pestaña Actions. Cada caja es una fase del ciclo:

| Caja | Quién | Qué comprueba |
|---|---|---|
| Cambio | Automático | Qué PR se fusionó y si cita una historia |
| Historia | Persona | El PO la aprobó |
| Construccion | Persona y CI | El PR y su CI: lint, pruebas, compilación e imagen |
| Agentes | Agentes de IA | El Revisor y el Lanzador dieron su visto bueno |
| Autorizacion | Persona | El PO autorizó publicar |
| Publicacion | Vercel y agente | La web está en Vercel y, después, la historia cerrada en Jira |
| Lanzamiento | Automático | Crea el *Release* con el enlace |

GitHub muestra las cajas plegadas: **Show all jobs** enseña sus pasos.

- **Rojo**: falta la evidencia de ese paso, y lo que depende de él no se ejecuta.
- **Gris**: omitido. Un PR que no cita ninguna historia no tiene ciclo que mostrar ni lanzamiento.

Para volver a ver el ciclo de un PR ya fusionado: Actions → Lanzamiento → **Run workflow** y su número. Solo lee.

La evidencia la publica la plataforma MCP en el commit del PR, con estados que empiezan por `AIDLC / `. La web la publica Vercel, conectado a este repositorio.

## Imagen

```
docker build --tag mcp-exercise-0001 .
docker run --rm --publish 8080:8080 mcp-exercise-0001
```

Sirve los archivos con nginx, sin privilegios, en el puerto 8080. La política de seguridad de `nginx.conf` solo admite recursos propios: si usas una API en otro dominio, añádelo a `connect-src`.

Las versiones son exactas. Dependabot propone las nuevas.
