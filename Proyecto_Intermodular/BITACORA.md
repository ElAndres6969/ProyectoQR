# Bitácora de Backup y Restauración

## Incidencias detectadas

1. Necesidad de un sistema de copia y restauración de la base de datos MySQL.
   - Estado: resuelto.
   - Acción: se implementaron endpoints específicos en `backend/routes/backup.js` y una utilidad CLI en `backend/backup-cli.js`.

2. Riesgo de mantener archivos de backup inseguros o sin control de acceso.
   - Estado: resuelto.
   - Acción: las rutas de backup y restauración requieren autenticación y solo permisos de administrador (`allowRoles(1)`).

3. Dependencia del entorno de ejecución para herramientas externas (`mysqldump`, `mysql`).
   - Estado: resuelto.
   - Acción: se implementó una solución nativa en Node.js usando `mysql2` para exportar e importar el esquema y datos de la base de datos.

## Soluciones aplicadas

- `backend/services/backup.js`
  - Genera un archivo SQL completo con `SHOW CREATE TABLE` y `INSERT` para cada tabla.
  - Guarda los backups en `backend/backups/`.
  - Restaura la base de datos desde un archivo SQL existente.

- `backend/routes/backup.js`
  - `POST /api/backup/create` -> crea un backup.
  - `POST /api/backup/restore` -> restaura un backup existente.
  - `GET /api/backup/list` -> lista los backups disponibles.
  - `GET /api/backup/download?filename=...` -> descarga un archivo de backup.

- `backend/backup-cli.js`
  - Proporciona comandos CLI: `create`, `list`, `restore`.

## Validación

- Se añadió el endpoint en `backend/server.js` con la ruta `/api/backup`.
- Se comprobó que la estructura de archivos y rutas está registrada en el servidor.

## Próximos pasos

- Añadir un panel de interfaz para control de backups si se desea una experiencia visual.
- Implementar rotación de backups automáticos y copias off-site si es necesario.
