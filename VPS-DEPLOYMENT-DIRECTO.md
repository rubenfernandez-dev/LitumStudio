# 🚀 Deployment Directo a VPS - LitumStudio Portfolio

## ⚡ Proceso Completo para VPS

### PASO 1: Preparar Archivos para VPS
```powershell
# Ejecutar desde tu PC para crear el paquete
npm run vps:simple
```

### PASO 2: Conectar a tu VPS
```bash
# Cambiar por tu IP real
ssh root@tu-ip-vps
```

### PASO 3: Setup Inicial del VPS (si no lo has hecho)
```bash
# Actualizar sistema
apt update && apt upgrade -y

# Instalar dependencias
apt install -y docker.io docker-compose curl wget git unzip nano

# Habilitar Docker
systemctl enable docker
systemctl start docker

# Crear directorio del proyecto
mkdir -p /var/www/litumstudio
cd /var/www/litumstudio
```

### PASO 4: Subir y Extraer Proyecto
```bash
# Si usaste el script npm run vps:simple, el archivo ZIP estará listo
# Súbelo usando WinSCP a /tmp/litumstudio-portfolio.zip

# O si tienes scp en tu PC:
# scp litumstudio-portfolio.zip root@tu-ip-vps:/tmp/

# En el VPS, extraer archivos
cd /var/www/litumstudio
unzip /tmp/litumstudio-portfolio.zip
chmod +x *.sh
```

### PASO 5: Configurar Variables de Entorno para VPS
```bash
# Editar configuración
nano .env
```

**Configuración .env para VPS (COPIAR EXACTAMENTE):**
```bash
# ===== SERVIDOR =====
NODE_ENV=production
PORT=3000

# ===== BASE DE DATOS =====
# MongoDB con Docker (autenticado)
MONGODB_URI=mongodb://litumstudio_user:LitumStudio2025!@localhost:27017/litumstudio

# Credenciales MongoDB Docker
MONGO_ROOT_USER=admin
MONGO_ROOT_PASS=LitumAdminPass2025!

# ===== REDIS =====
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=LitumRedis2025!

# ===== SEGURIDAD =====
JWT_SECRET=LitumStudio_JWT_Secret_Key_Very_Long_And_Secure_2025_Change_This

# ===== EMAIL =====
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=litumstudio@litum3d.com
EMAIL_PASS=tu_gmail_app_password_aqui

# ===== DOMINIO =====
SITE_URL=https://litumstudio.dev
API_URL=https://litumstudio.dev/api
ALLOWED_ORIGINS=https://litumstudio.dev,https://www.litumstudio.dev

# ===== CONFIGURACIÓN ADICIONAL =====
LOG_LEVEL=info
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
WHATSAPP_NUMBER=+41772186229
ADMIN_EMAIL=litumstudio@litum3d.com
COMPANY_NAME=LitumStudio
COMPANY_TAGLINE=Web, Apps & Digital Solutions
```

### PASO 6: Configurar DNS (CRÍTICO)
**En tu proveedor de dominio (donde compraste litumstudio.dev):**
```
Tipo: A
Nombre: @
Valor: [IP_DE_TU_VPS]

Tipo: A
Nombre: www
Valor: [IP_DE_TU_VPS]
```

**Verificar DNS:**
```bash
# Desde tu VPS o PC
dig +short litumstudio.dev
dig +short www.litumstudio.dev
# Ambos deben devolver la IP de tu VPS
```

### PASO 7: Deployment Completo
```bash
# En el VPS, ejecutar deployment
cd /var/www/litumstudio
sudo ./deploy.sh
```

**El script hará automáticamente:**
- ✅ Construir imágenes Docker
- ✅ Iniciar MongoDB, Redis, Nginx
- ✅ Configurar SSL con Let's Encrypt
- ✅ Iniciar la aplicación
- ✅ Configurar renovación automática SSL

### PASO 8: Verificación
```bash
# Verificar servicios
docker-compose ps

# Ver logs
docker-compose logs -f litumstudio-app

# Verificar sitio web
curl -I https://litumstudio.dev

# Verificar API
curl https://litumstudio.dev/api/health
```

## 🔧 Solución de Problemas

### SSL no funciona
```bash
# Verificar requisitos SSL
sudo ./check-ssl-requirements.sh

# Reconfigurar SSL
sudo ./setup-ssl.sh
```

### MongoDB no conecta
```bash
# Ver logs de MongoDB
docker-compose logs mongodb

# Reiniciar MongoDB
docker-compose restart mongodb

# Verificar conexión
docker-compose exec mongodb mongo --eval "db.adminCommand('ismaster')"
```

### Servicios no inician
```bash
# Ver todos los logs
docker-compose logs

# Reiniciar todo
docker-compose down
docker-compose up -d

# Verificar espacio en disco
df -h
```

## 📋 Comandos Útiles VPS

```bash
# Monitoreo del sistema
sudo ./vps-monitor.sh

# Backup completo
sudo ./backup.sh

# Gestión SSL
sudo ./ssl-manager.sh

# Ver información del VPS
vps-info

# Reiniciar servicios
docker-compose restart

# Ver logs en tiempo real
docker-compose logs -f
```

## 🎯 Checklist Final

- [ ] VPS actualizado y con Docker instalado
- [ ] Proyecto subido y extraído en `/var/www/litumstudio`
- [ ] Archivo `.env` configurado con passwords seguros
- [ ] DNS configurado apuntando a IP del VPS
- [ ] `sudo ./deploy.sh` ejecutado exitosamente
- [ ] SSL configurado automáticamente
- [ ] Sitio accesible en https://litumstudio.dev
- [ ] APIs funcionando en https://litumstudio.dev/api/health

## 🆘 Si necesitas ayuda

1. **Ver logs detallados**: `docker-compose logs -f`
2. **Monitorear VPS**: `sudo ./vps-monitor.sh`
3. **Contactar soporte**: litumstudio@litum3d.com

---

**¡Tu LitumStudio Portfolio estará online en producción!** 🚀🌍