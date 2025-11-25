# 🚀 Guía Completa de Deployment VPS - LitumStudio Portfolio

Esta guía te llevará paso a paso para deployar tu portfolio profesional de LitumStudio en un VPS de producción.

## 🎯 Preparación del VPS

### 📋 Requisitos del Servidor
- **OS**: Ubuntu 20.04+ LTS / CentOS 8+ / Debian 10+
- **RAM**: Mínimo 2GB (Recomendado 4GB+)
- **CPU**: 2 cores mínimo
- **Almacenamiento**: 20GB SSD mínimo
- **Red**: IP pública estática
- **Puertos**: 22, 80, 443 abiertos

### 🌐 Proveedores VPS Recomendados
- **DigitalOcean** - $6/mes (2GB RAM, 1 CPU, 50GB SSD)
- **Linode** - $5/mes (1GB RAM) / $10/mes (2GB RAM)
- **Vultr** - $6/mes (2GB RAM, 1 CPU, 55GB SSD)
- **Hetzner** - €4.15/mes (4GB RAM, 2 CPU, 40GB SSD)
- **AWS Lightsail** - $5/mes (1GB RAM)

## 🔧 Configuración Inicial del VPS

### 1. Conectar al VPS
```bash
# Conectar vía SSH
ssh root@tu-ip-del-vps

# O si tienes usuario específico
ssh usuario@tu-ip-del-vps
```

### 2. Actualizar Sistema
```bash
# Ubuntu/Debian
sudo apt update && sudo apt upgrade -y

# CentOS/RHEL
sudo yum update -y
# O en versiones más nuevas
sudo dnf update -y
```

### 3. Instalar Dependencias Base
```bash
# Ubuntu/Debian
sudo apt install -y curl wget git unzip software-properties-common

# CentOS/RHEL
sudo yum install -y curl wget git unzip
```

### 4. Configurar Firewall
```bash
# Ubuntu (ufw)
sudo ufw allow ssh
sudo ufw allow http
sudo ufw allow https
sudo ufw enable

# CentOS (firewalld)
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

## 🐳 Instalación de Docker

### Instalación Automática
```bash
# Script oficial de Docker (funciona en la mayoría de distribuciones)
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Agregar usuario al grupo docker (opcional, para no usar sudo)
sudo usermod -aG docker $USER

# Reiniciar sesión para aplicar cambios
exit
ssh usuario@tu-ip-del-vps
```

### Instalación Manual (Ubuntu)
```bash
# Actualizar paquetes
sudo apt update

# Instalar dependencias
sudo apt install -y apt-transport-https ca-certificates curl gnupg lsb-release

# Agregar clave GPG oficial de Docker
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

# Agregar repositorio
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Instalar Docker
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io

# Instalar Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/download/v2.21.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verificar instalación
docker --version
docker-compose --version
```

### Configurar Docker para Inicio Automático
```bash
sudo systemctl enable docker
sudo systemctl start docker
```

## 📁 Deployment del Proyecto

### 1. Subir Código al VPS

#### Opción A: Git Clone (Recomendado)
```bash
# Crear directorio del proyecto
sudo mkdir -p /var/www/litumstudio
sudo chown $USER:$USER /var/www/litumstudio
cd /var/www/litumstudio

# Clonar repositorio
git clone https://github.com/tu-usuario/litumstudio-portfolio.git .

# O si no tienes git configurado, subir archivos manualmente
```

#### Opción B: SCP/SFTP
```bash
# Desde tu máquina local, comprimir proyecto
tar -czf litumstudio-portfolio.tar.gz --exclude=node_modules --exclude=.git .

# Subir al VPS
scp litumstudio-portfolio.tar.gz usuario@tu-ip-del-vps:/tmp/

# En el VPS, extraer
sudo mkdir -p /var/www/litumstudio
cd /var/www/litumstudio
sudo tar -xzf /tmp/litumstudio-portfolio.tar.gz
sudo chown -R $USER:$USER /var/www/litumstudio
```

#### Opción C: Rsync (Sincronización)
```bash
# Desde tu máquina local
rsync -avz --exclude=node_modules --exclude=.git --exclude=logs ./ usuario@tu-ip-del-vps:/var/www/litumstudio/
```

### 2. Configurar Variables de Entorno
```bash
cd /var/www/litumstudio

# Copiar archivo de ejemplo
cp .env.example .env

# Editar configuración
nano .env
```

#### Configuración de Producción (.env)
```bash
# === SERVIDOR ===
NODE_ENV=production
PORT=3000

# === BASE DE DATOS ===
MONGODB_URI=mongodb://litumstudio_user:TU_PASSWORD_SEGURA@localhost:27017/litumstudio
MONGO_ROOT_USER=admin
MONGO_ROOT_PASS=TU_PASSWORD_ROOT_MONGO

# === REDIS ===
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=TU_PASSWORD_REDIS

# === SEGURIDAD ===
JWT_SECRET=tu_jwt_secret_muy_seguro_y_largo_cambialo_en_produccion

# === EMAIL ===
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=litumstudio@litum3d.com
EMAIL_PASS=tu_app_password_gmail

# === CONFIGURACIÓN SITIO ===
SITE_URL=https://litumstudio.dev
API_URL=https://litumstudio.dev/api
ALLOWED_ORIGINS=https://litumstudio.dev,https://www.litumstudio.dev

# === WHATSAPP ===
WHATSAPP_NUMBER=+41772186229

# === EMPRESA ===
ADMIN_EMAIL=litumstudio@litum3d.com
COMPANY_NAME=LitumStudio
COMPANY_TAGLINE=Web, Apps & Digital Solutions
```

### 3. Configurar DNS

#### En tu Proveedor de Dominio (ej: Namecheap, GoDaddy, Cloudflare)
```
Tipo: A
Nombre: @
Valor: [IP_DE_TU_VPS]

Tipo: A
Nombre: www  
Valor: [IP_DE_TU_VPS]
```

#### Verificar Propagación DNS
```bash
# Verificar desde el VPS
dig +short litumstudio.dev
dig +short www.litumstudio.dev

# Debe devolver la IP de tu VPS
```

## 🚀 Deployment Automático

### 1. Verificar Requisitos SSL
```bash
cd /var/www/litumstudio
chmod +x *.sh
sudo ./check-ssl-requirements.sh
```

### 2. Ejecutar Deployment
```bash
# Deployment con SSL automático
sudo ./deploy.sh
```

Si todo está correcto, el script:
- ✅ Construirá las imágenes Docker
- ✅ Iniciará todos los servicios
- ✅ Configurará la base de datos
- ✅ Ejecutará el seeding de datos
- ✅ Configurará SSL con Let's Encrypt

### 3. Configurar SSL (si no se hizo automáticamente)
```bash
sudo ./setup-ssl.sh
```

## 🔍 Verificación del Deployment

### 1. Verificar Servicios
```bash
# Ver servicios Docker
docker-compose ps

# Ver logs
docker-compose logs -f

# Verificar conectividad
curl -I http://litumstudio.dev
curl -I https://litumstudio.dev
```

### 2. Test de Funcionalidades
```bash
# Test API de contacto
curl -X POST https://litumstudio.dev/api/contact \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@test.com","message":"Test message"}'

# Test API de proyectos
curl https://litumstudio.dev/api/projects

# Test health check
curl https://litumstudio.dev/api/health
```

## 🔧 Configuración Avanzada

### 1. Configurar PM2 (Alternativo a Docker)
```bash
# Instalar Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Instalar PM2
sudo npm install -g pm2

# Instalar dependencias del proyecto
npm install --production

# Iniciar con PM2
pm2 start ecosystem.config.js --env production
pm2 startup
pm2 save
```

### 2. Configurar Nginx Directo (sin Docker)
```bash
# Instalar Nginx
sudo apt install nginx

# Copiar configuración
sudo cp nginx.conf /etc/nginx/sites-available/litumstudio
sudo ln -s /etc/nginx/sites-available/litumstudio /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default

# Test y reiniciar
sudo nginx -t
sudo systemctl restart nginx
```

### 3. Configurar Monitoreo
```bash
# Instalar htop para monitoreo de recursos
sudo apt install htop

# Configurar logrotate para logs
sudo tee /etc/logrotate.d/litumstudio > /dev/null <<EOF
/var/www/litumstudio/logs/*.log {
    daily
    missingok
    rotate 52
    compress
    notifempty
    create 644 www-data www-data
    postrotate
        docker-compose exec litumstudio-app kill -USR1 1
    endscript
}
EOF
```

## 📊 Monitoreo y Mantenimiento

### 1. Scripts de Monitoreo
```bash
# Script de health check
cat > /usr/local/bin/litumstudio-healthcheck.sh << 'EOF'
#!/bin/bash
SITE_URL="https://litumstudio.dev"
EMAIL="litumstudio@litum3d.com"

if ! curl -f -s $SITE_URL/api/health > /dev/null; then
    echo "🚨 ALERTA: LitumStudio Portfolio no responde" | mail -s "ALERTA SITIO WEB" $EMAIL
    
    # Reintentar reiniciar servicios
    cd /var/www/litumstudio
    docker-compose restart
fi
EOF

chmod +x /usr/local/bin/litumstudio-healthcheck.sh

# Agregar a cron (cada 5 minutos)
(crontab -l 2>/dev/null; echo "*/5 * * * * /usr/local/bin/litumstudio-healthcheck.sh") | crontab -
```

### 2. Backup Automático
```bash
# Configurar backup diario
(crontab -l 2>/dev/null; echo "0 2 * * * cd /var/www/litumstudio && ./backup.sh") | crontab -
```

### 3. Actualizaciones Automáticas
```bash
# Script de actualización
cat > /usr/local/bin/update-litumstudio.sh << 'EOF'
#!/bin/bash
cd /var/www/litumstudio

# Backup antes de actualizar
./backup.sh

# Pull cambios
git pull origin main

# Reconstruir y reiniciar
docker-compose build --no-cache
docker-compose up -d

echo "LitumStudio actualizado: $(date)" >> /var/log/litumstudio-updates.log
EOF

chmod +x /usr/local/bin/update-litumstudio.sh
```

## 🚨 Solución de Problemas

### Problema: Servicios no inician
```bash
# Ver logs detallados
docker-compose logs litumstudio-app
docker-compose logs mongodb
docker-compose logs nginx

# Verificar recursos
df -h
free -h
docker system df
```

### Problema: SSL no funciona
```bash
# Verificar certificados
sudo certbot certificates

# Ver logs SSL
sudo tail -f /var/log/letsencrypt/letsencrypt.log

# Regenerar certificados
sudo ./setup-ssl.sh
```

### Problema: Base de datos no conecta
```bash
# Verificar MongoDB
docker-compose exec mongodb mongo --eval "db.adminCommand('ismaster')"

# Ver logs MongoDB
docker-compose logs mongodb

# Reiniciar solo MongoDB
docker-compose restart mongodb
```

### Problema: Performance lenta
```bash
# Monitorear recursos
htop
iotop
docker stats

# Optimizar Docker
docker system prune -f
docker volume prune -f

# Verificar espacio en disco
df -h
du -sh /var/www/litumstudio/*
```

## 📈 Optimización de Performance

### 1. Configurar Caché Redis
```bash
# Ya incluido en docker-compose.yml
# Verificar que Redis esté funcionando
docker-compose exec redis redis-cli ping
```

### 2. Configurar CDN (Cloudflare)
- Registrar dominio en Cloudflare
- Configurar DNS en Cloudflare
- Habilitar proxy (nube naranja)
- Configurar SSL/TLS: Full (strict)
- Habilitar caché y optimizaciones

### 3. Configurar Compresión
```bash
# Ya incluido en nginx.conf
# Verificar compresión
curl -H "Accept-Encoding: gzip" -I https://litumstudio.dev
```

## 🔒 Seguridad Adicional

### 1. Configurar Fail2ban
```bash
# Instalar fail2ban
sudo apt install fail2ban

# Configurar para SSH
sudo tee /etc/fail2ban/jail.local > /dev/null <<EOF
[sshd]
enabled = true
port = ssh
filter = sshd
logpath = /var/log/auth.log
maxretry = 3
bantime = 3600
EOF

sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

### 2. Cambiar Puerto SSH (Opcional)
```bash
# Editar configuración SSH
sudo nano /etc/ssh/sshd_config

# Cambiar línea: Port 22 -> Port 2222
# Reiniciar SSH
sudo systemctl restart ssh

# Actualizar firewall
sudo ufw allow 2222/tcp
sudo ufw delete allow ssh
```

### 3. Configurar Actualizaciones Automáticas
```bash
# Ubuntu/Debian
sudo apt install unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
```

## 📱 Configuración de Dominio y SSL

### 1. Configuración DNS Avanzada
```
# Registros recomendados
A     @              [IP_VPS]
A     www            [IP_VPS]
AAAA  @              [IPv6_VPS]  (si tienes IPv6)
AAAA  www            [IPv6_VPS]  (si tienes IPv6)
MX    @              (si planeas email)
TXT   @              "v=spf1 include:_spf.google.com ~all" (si usas Gmail)
```

### 2. Verificación Final
```bash
# Test completo del sitio
curl -I https://litumstudio.dev
curl -I https://www.litumstudio.dev

# Test SSL
openssl s_client -connect litumstudio.dev:443 -servername litumstudio.dev

# Test de todos los endpoints
curl https://litumstudio.dev/api/health
curl https://litumstudio.dev/api/projects
```

---

## 🎉 ¡Deployment Completado!

Tu **LitumStudio Portfolio** ahora está funcionando en producción con:

✅ **HTTPS automático** con Let's Encrypt  
✅ **Backend Node.js** profesional con APIs  
✅ **Base de datos MongoDB** configurada  
✅ **Sistema de email** funcionando  
✅ **WhatsApp integration** lista  
✅ **Backup automático** configurado  
✅ **Monitoreo** en funcionamiento  
✅ **Seguridad** optimizada  

**🌐 Tu sitio web profesional está disponible en:**
- https://litumstudio.dev
- https://www.litumstudio.dev

**📧 Para soporte:** litumstudio@litum3d.com

---

**LitumStudio** - Web, Apps & Digital Solutions