---
name: revly-shadcn-ui
description: Evalúa, integra y valida componentes shadcn/ui en Revly preservando el sistema visual existente.
---

1. Inspecciona `components.json` si existe, los alias y `src/components/ui`. Identifica la base del componente y comprueba si ya existe un equivalente en Revly.
2. Abre la documentación oficial vigente del componente y, si usas el CLI, su referencia oficial. Confirma la compatibilidad con las versiones instaladas y los efectos sobre los archivos y dependencias.
3. Si la tarea requiere incorporar un componente, limita la instalación al componente y dependencias necesarias. Revisa el diff generado antes de usarlo. La ausencia de `components.json` solo requiere inicializar shadcn/ui cuando la tarea justifique introducirlo.
4. Comprueba variantes, teclado y foco, etiquetas accesibles y, según el componente, apertura, cierre y restauración del foco. Revisa el tema visual y ejecuta los checks pertinentes.
5. Entrega el componente y la documentación utilizada, los archivos y dependencias que cambiaron y los resultados de la verificación.

- [Componentes oficiales](https://ui.shadcn.com/docs/components)
- [Instalación para Next.js](https://ui.shadcn.com/docs/installation/next)
- [Configuración components.json](https://ui.shadcn.com/docs/components-json)
- [CLI](https://ui.shadcn.com/docs/cli)
- [Theming](https://ui.shadcn.com/docs/theming)
