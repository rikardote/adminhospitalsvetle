# Manual Operativo, Despliegue y Respaldos

## 1. Roles y operación diaria

### Subdirector / Usuario Hospitalario
1. **Inicio de sesión:** ingresar con correo institucional y contraseña en `/login`.
2. **Incidencias (`/incidencias`):**
   - Captura rápida: seleccionar categoría (o crear una nueva al vuelo con `+ Nueva`), tipo, nivel de riesgo y descripción.
   - Seguimiento: agregar avances cronológicos, obstáculos y apoyo requerido sin perder el historial.
   - Cierre o baja lógica: permitido **únicamente mientras administración central no haya revisado la incidencia**.
3. **Compromisos (`/compromisos`):**
   - Atender compromisos descendentes asignados por administración y solicitar apoyo mediante compromisos ascendentes.
   - Documentar cumplimiento con notas y evidencias (adjuntar un archivo no marca cumplido automáticamente).
4. **Evidencias:**
   - Se permiten `JPG`, `PNG`, `WebP`, `PDF`, `DOC/DOCX` y `XLS/XLSX` (máximo 10 MB).
   - Imágenes y PDF cuentan con **Vista previa** en sitio; los demás formatos se descargan de forma autorizada.
   - **Advertencia:** no subir fotografías ni documentos con datos personales identificables de pacientes.
5. **Mensajería y Notificaciones (`/mensajes`, `/notificaciones`):**
   - Conversaciones privadas visibles únicamente para sus participantes.
   - Los acuerdos formales alcanzados por mensaje deben registrarse también como compromiso o seguimiento.

### Administrador Central
- **Dashboard (`/dashboard`):** vista consolidada con semáforo operativo objetivo por hospital (`verde`, `amarillo`, `rojo`), centro de atención prioritaria y exportación `.xlsx`.
- **Revisión de incidencias:** al marcar una incidencia como revisada (o agregar seguimiento central), queda bloqueado su cierre/borrado directo desde el hospital.
- **Administración (`/admin/*`):** alta/desactivación de hospitales, usuarios, roles, catálogos y consulta de bitácora (`activity_logs`).

---

## 2. Despliegue en producción

### Variables de entorno requeridas (`.env`)
```env
DATABASE_URL="./local.db" # o cadena de conexión MariaDB en producción
ORIGIN="https://tu-dominio-institucional.gob.mx"
```

### Ejecución con Node (`@sveltejs/adapter-node`)
```bash
npm ci
npm run build
NODE_ENV=production node build
```

### Ejecución con Docker
```bash
docker build -t adminhosp:latest .
docker run -d \
  -p 3000:3000 \
  -e DATABASE_URL=/app/data/local.db \
  -v adminhosp_data:/app/data \
  -v adminhosp_storage:/app/storage \
  adminhosp:latest
```
Se recomienda colocar un proxy inverso (**Nginx** o **Caddy**) delante con certificado **HTTPS**.

---

## 3. Respaldo y restauración

### Respaldo (SQLite + Evidencias privadas)
```bash
# Respaldo consistente de SQLite (WAL)
sqlite3 local.db ".backup 'backup_$(date +%Y%m%d_%H%M%S).db'"

# Respaldo de archivos privados
tar -czf storage_$(date +%Y%m%d_%H%M%S).tar.gz storage/
```

*(En despliegue con MariaDB: usar `mariadb-dump --single-transaction adminhosp > backup.sql`).*

### Restauración
```bash
# Detener la aplicación, restaurar base y evidencias, y reiniciar
cp backup_YYYYMMDD_HHMMSS.db local.db
tar -xzf storage_YYYYMMDD_HHMMSS.tar.gz
```
