---
name: revly-tailwind-css
description: Implementa y verifica estilos, temas, utilidades y diseño responsive con Tailwind CSS en Revly.
---

1. Comprueba Tailwind en el lockfile y localiza el CSS de entrada, el tema y los componentes que ya resuelven el patrón.
2. Abre la documentación oficial actual de la API afectada y confirma su compatibilidad con la versión instalada.
3. Reutiliza tokens y variantes. Conserva la paleta stone en tema claro. Si una variante depende de datos, usa un mapeo de clases completas que el escáner pueda detectar.
4. Comprueba el resultado en los tamaños afectados y en tema claro y oscuro. Revisa desbordamientos, contraste, foco visible y estados interactivos. Ejecuta los checks del proyecto que cubran el cambio.
5. Entrega los archivos cambiados, los tamaños y estados verificados, los comandos y resultados y cualquier comprobación que falte.

- [Tailwind con Next.js](https://tailwindcss.com/docs/installation/framework-guides/nextjs)
- [Variables de tema](https://tailwindcss.com/docs/theme)
- [Diseño responsive](https://tailwindcss.com/docs/responsive-design)
- [Detección de clases](https://tailwindcss.com/docs/detecting-classes-in-source-files)
