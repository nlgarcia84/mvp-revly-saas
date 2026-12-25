# Harness de ingeniería de Revly

Notion define las prioridades y criterios. GitHub conserva el cambio, las revisiones y CI. Usa el perfil correspondiente para ejecutar la tarea y vincula la evidencia a su ficha de Notion o PR cuando se autorice su actualización.

| Tipo de tarea | Perfil | Evidencia para entregar |
|---|---|---|
| Interfaz, accesibilidad y experiencia | `frontend` | Rutas y estados probados en local o Preview, móvil y escritorio según el cambio |
| Acciones, APIs e integraciones | `backend` | Contratos afectados, autorización, fallos y reintentos probados |
| Prisma, migraciones y RLS | `database` | Impacto para datos existentes, replay y diff en BD desechable o CI, permisos relevantes |
| Validación independiente | `qa` | Hallazgos por impacto, evidencia y límites de la cobertura |
| Preparación y seguimiento de publicación | `release` | PR y SHA revisados, CI, entorno, migración, promoción y smoke checks del workflow |

## Flujo por tarea

1. Identifica el objetivo, los criterios de aceptación y la evidencia que ya existe. Inspecciona la rama y el diff antes de editar. Trabaja en una rama de feature para cambios de producto.
2. Usa el perfil del dominio y abre la documentación oficial vigente para las APIs o herramientas afectadas. Comprueba las versiones instaladas en el lockfile. Si no puedes consultar la fuente, indica la comprobación pendiente.
3. Implementa el cambio por la entrada normal de la aplicación. Si hay dominios independientes y el usuario pide delegación, asigna archivos o resultados distintos a cada subagente. Usa QA cuando haya un cambio verificable.
4. Ejecuta las comprobaciones pertinentes y vincula los resultados al SHA y al entorno. Los checks locales y CI se complementan con evidencia de Preview cuando el cambio depende de plataforma, permisos o servicios externos.
5. Entrega el estado, evidencia y pendientes. El flujo de publicación está documentado en [CI/CD](CI_CD.md). Un merge a `main` activa Producción. Revisa el PR y el entorno antes de fusionar o aprobar un despliegue.

## Verificación local

Usa Node según `.nvmrc` y dependencias ya instaladas. Para cambios pequeños, también puedes ejecutar el comando o la suite que cubra directamente el cambio.

```sh
npm run harness -- frontend --plan
npm run harness -- frontend
npm run harness -- backend database
npm run harness -- qa
npm run harness -- release
```

`--plan` muestra los comandos sin ejecutarlos. El harness combina las comprobaciones de los perfiles, evita duplicados y se detiene ante el primer fallo. Usa variables ficticias de CI y, si detecta archivos dotenv que podrían cargar credenciales reales, pide un checkout de pruebas sin esos archivos. El perfil de base de datos valida el esquema local. El replay y la comparación contra una base se ejecutan en el job desechable de [CI](../.github/workflows/validate.yml).

La verificación local genera el cliente de Prisma, ejecuta las suites pertinentes y compila según el perfil. El acceso a Preview, la migración remota, la publicación y los smoke checks de producción se gestionan mediante sus flujos correspondientes.

## Ejemplo de delegación

> Implementa la tarea del roadmap sobre la tabla de clientes. Delega la interfaz móvil a `frontend` y, cuando esté lista, pide a `qa` revisar filtrado, foco y navegación por teclado en Preview. Devuelve el diff y los checks. Mantén las acciones de cliente existentes.

Los perfiles delimitan el trabajo mediante instrucciones. Las herramientas, el sandbox y las aprobaciones efectivas dependen de la sesión principal.
