---
name: revly-nextjs-best-practices
description: Implementa y verifica cambios de Next.js App Router, límites servidor-cliente, datos y rendimiento en Revly.
---

1. Identifica la ruta, sus layouts y la frontera cliente-servidor, y comprueba Next.js y React en el lockfile.
2. Abre la documentación oficial actual para la API o convención que vas a aplicar y comprueba su compatibilidad con las versiones instaladas.
3. Mantén reducidas las fronteras de cliente. Revisa serialización, caché y revalidación cuando afecten al flujo. Conserva los contratos de las acciones existentes e inicializa de forma perezosa los clientes que dependan de variables de entorno.
4. Verifica la ruta desde su entrada normal, incluidos los estados de carga y error pertinentes. Ejecuta el typecheck y las pruebas específicas. Comprueba el build cuando cambien fronteras servidor-cliente, imports durante el build o configuración de rutas.
5. Entrega rutas, decisiones de runtime, resultados de los checks y cualquier límite de verificación.

- [Server y Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- [Obtención de datos](https://nextjs.org/docs/app/getting-started/fetching-data)
- [Caché](https://nextjs.org/docs/app/getting-started/caching)
- [Lista de comprobación de producción](https://nextjs.org/docs/app/guides/production-checklist)
