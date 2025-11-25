# 🌐 Conexión y Deployment a VPS - LitumStudio Portfolio

## 🔧 Preparación Inicial

### 1. 📋 Información que Necesitas
Antes de empezar, asegúrate de tener:

- **IP del VPS**: `xxx.xxx.xxx.xxx`
- **Usuario**: `root` (o el usuario que te dieron)
- **Contraseña** o **clave SSH**
- **Dominio**: `litumstudio.dev` (o tu dominio)
- **Email**: `litumstudio@litum3d.com`

### 2. 🔑 Método de Conexión

#### Opción A: Contraseña
```bash
ssh root@tu-ip-vps
# Te pedirá la contraseña
```

#### Opción B: Clave SSH (más seguro)
```bash
# Si tienes clave SSH
ssh -i /ruta/a/tu/clave.pem root@tu-ip-vps

# En Windows con PuTTY
# Usar la IP y puerto 22
```

## 🚀 Proceso de Deployment Completo

### PASO 1: Conectar al VPS
```bash
# Ejemplo con IP real
ssh root@198.51.100.10

# Primera vez te preguntará si confías en el servidor
# Responde 'yes'
```

### PASO 2: Configuración Inicial del VPS
```bash
# Una vez conectado al VPS, descarga el script de setup
wget https://raw.githubusercontent.com/litumstudio/portfolio/main/vps-setup.sh

# Si no tienes wget, usa curl
curl -O https://raw.githubusercontent.com/litumstudio/portfolio/main/vps-setup.sh

# O crea el archivo manualmente
nano vps-setup.sh
# Copia el contenido del script vps-setup.sh de tu proyecto

# Hacer ejecutable y ejecutar
chmod +x vps-setup.sh
sudo ./vps-setup.sh
```

**El script automáticamente:**
- ✅ Actualiza el sistema
- ✅ Instala Docker y Docker Compose
- ✅ Configura firewall (puertos 80, 443, 22)
- ✅ Crea usuario `litumstudio`
- ✅ Configura swap para mejor rendimiento
- ✅ Instala herramientas de monitoreo

### PASO 3: Subir tu Proyecto al VPS

#### Método A: Git Clone (Recomendado si tienes GitHub)
```bash
# Crear directorio del proyecto
sudo mkdir -p /var/www/litumstudio
sudo chown $USER:$USER /var/www/litumstudio
cd /var/www/litumstudio

# Clonar desde GitHub (si tienes el repo público)
git clone https://github.com/tu-usuario/litumstudio-portfolio.git .
```

#### Método B: SCP desde tu PC (Si no tienes Git)
```bash
# Desde tu PC (Windows/Mac/Linux), comprimir proyecto
# Ejecutar en PowerShell/Terminal LOCAL (no en VPS)
cd "C:\Users\Ruben\Desktop\A.Ruben_fernandez_trabajoJAVASCRIPT"
tar -czf litumstudio-portfolio.tar.gz --exclude=node_modules --exclude=.git .

# Subir al VPS (cambiar la IP por la tuya)
scp litumstudio-portfolio.tar.gz root@tu-ip-vps:/tmp/

# Luego en el VPS
cd /var/www/litumstudio
sudo tar -xzf /tmp/litumstudio-portfolio.tar.gz
sudo chown -R $USER:$USER /var/www/litumstudio
```

#### Método C: SFTP con WinSCP (Windows)
1. Descargar WinSCP: https://winscp.net/
2. Conectar con IP, usuario y contraseña
3. Navegar a `/var/www/litumstudio`
4. Subir todos los archivos del proyecto

### PASO 4: Configurar Variables de Entorno
```bash
cd /var/www/litumstudio

# Copiar archivo de configuración
cp .env.example .env

# Editar configuración (usar nano o vim)
nano .env
```

**Configuración crítica en .env:**
```bash
# === SERVIDOR ===
NODE_ENV=production
PORT=3000

# === BASE DE DATOS ===
MONGODB_URI=mongodb://litumstudio_user:MI_PASSWORD_SEGURA@localhost:27017/litumstudio
MONGO_ROOT_USER=admin
MONGO_ROOT_PASS=MI_PASSWORD_ROOT_SEGURA

# === REDIS ===
REDIS_PASSWORD=MI_PASSWORD_REDIS

# === SEGURIDAD ===
JWT_SECRET=mi_jwt_secret_muy_largo_y_seguro_cambiar_en_produccion

# === EMAIL ===
EMAIL_USER=litumstudio@litum3d.com
EMAIL_PASS=mi_app_password_gmail

# === DOMINIO ===
SITE_URL=https://litumstudio.dev
ALLOWED_ORIGINS=https://litumstudio.dev,https://www.litumstudio.dev
```

**⚠️ IMPORTANTE:** Cambiar todas las contraseñas por valores seguros

### PASO 5: Configurar DNS
**En tu proveedor de dominio** (Namecheap, GoDaddy, Cloudflare, etc.):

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
# Desde tu PC o el VPS
dig +short litumstudio.dev
dig +short www.litumstudio.dev
# Ambos deben devolver la IP de tu VPS
```

### PASO 6: Verificar Requisitos SSL
```bash
cd /var/www/litumstudio
chmod +x *.sh

# Verificar que todo esté listo para SSL
sudo ./check-ssl-requirements.sh
```

### PASO 7: Deployment Completo
```bash
# Ejecutar deployment automático
sudo ./deploy.sh
```

**El script hará:**
1. ✅ Construir imágenes Docker
2. ✅ Iniciar todos los servicios (app, MongoDB, Redis, Nginx)
3. ✅ Configurar SSL automático con Let's Encrypt
4. ✅ Configurar certificados y renovación automática
5. ✅ Ejecutar seeding de datos de ejemplo

### PASO 8: Verificación Final
```bash
# Verificar servicios
docker-compose ps

# Verificar sitio web
curl -I https://litumstudio.dev

# Ver logs si hay problemas
docker-compose logs -f
```

## 🔍 Solución de Problemas Comunes

### Problema: No puedo conectar por SSH
```bash
# Verificar que SSH esté habilitado
# Contactar a tu proveedor VPS

# Probar con puerto diferente si no funciona el 22
ssh -p 2222 root@tu-ip-vps
```

### Problema: DNS no propaga
```bash
# Esperar 24-48 horas para propagación completa
# Verificar en: https://dnschecker.org
# Usar temporalmente /etc/hosts para testing local
```

### Problema: SSL falla
```bash
# Verificar que DNS apunte al servidor
dig +short litumstudio.dev

# Verificar puertos abiertos
sudo netstat -tlnp | grep -E ":80 |:443 "

# Reintentar SSL
sudo ./setup-ssl.sh
```

### Problema: Servicios no inician
```bash
# Ver logs detallados
docker-compose logs

# Verificar recursos del VPS
free -h
df -h

# Reiniciar servicios
docker-compose restart
```

## 📱 Proveedores VPS Recomendados

### 💰 Económicos (5-10€/mes)
- **DigitalOcean**: Droplet 2GB RAM - $12/mes
- **Linode**: Nanode 1GB RAM - $5/mes  
- **Vultr**: Regular Performance 1GB - $6/mes
- **Hetzner**: CX21 4GB RAM - €5.83/mes

### 🔧 Configuración Mínima Recomendada
- **RAM**: 2GB (mínimo 1GB)
- **CPU**: 1 core (recomendado 2)
- **Almacenamiento**: 25GB SSD
- **Sistema**: Ubuntu 20.04/22.04 LTS

## 🛠️ Comandos Post-Deployment

```bash
# Monitoreo del sistema
sudo ./vps-monitor.sh

# Backup manual
sudo ./backup.sh

# Gestión SSL
sudo ./ssl-manager.sh

# Ver información del VPS
vps-info

# Logs en tiempo real
docker-compose logs -f litumstudio-app
```

## 🔄 Actualizaciones Futuras

```bash
# Para actualizar el sitio
cd /var/www/litumstudio

# Backup antes de actualizar
./backup.sh

# Actualizar código (si usas Git)
git pull origin main

# Reconstruir y reiniciar
docker-compose build --no-cache
docker-compose up -d
```

## 📞 Soporte

Si tienes problemas:

1. **Verificar logs**: `docker-compose logs`
2. **Monitorear recursos**: `sudo ./vps-monitor.sh`
3. **Revisar guías**: `SSL-SETUP.md`, `VPS-DEPLOYMENT.md`
4. **Contacto**: litumstudio@litum3d.com

---

## 🎉 ¡Resultado Final!

Una vez completado, tendrás:

- ✅ **https://litumstudio.dev** funcionando
- ✅ **Backend APIs** completamente funcionales  
- ✅ **SSL automático** con renovación
- ✅ **Email contact form** operativo
- ✅ **WhatsApp integration** lista
- ✅ **Backup automático** configurado
- ✅ **Monitoreo** del sistema activo

**¡Tu portfolio profesional de LitumStudio estará online!** 🚀🌍