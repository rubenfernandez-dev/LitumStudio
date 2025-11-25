# 🗄️ Configuración de Base de Datos - LitumStudio Portfolio

## 📋 Configuraciones Disponibles

### 🔧 **Desarrollo Local**
```bash
# Archivo: .env.development (o .env local)
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/litumstudio
```

**Requisitos:**
- MongoDB instalado localmente
- Base de datos: `litumstudio`
- Sin autenticación

### 🐳 **Docker (Desarrollo/Testing)**
```bash
# Archivo: .env
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/litumstudio

# Para Docker Compose
MONGO_ROOT_USER=admin
MONGO_ROOT_PASS=your_secure_password
```

**Ejecutar:**
```bash
docker-compose up mongodb
```

### 🚀 **Producción (VPS)**
```bash
# Archivo: .env
NODE_ENV=production
MONGODB_URI=mongodb://litumstudio_user:your_secure_password@localhost:27017/litumstudio
MONGO_ROOT_USER=admin
MONGO_ROOT_PASS=your_very_secure_root_password
```

## 🔍 **Solución de Problemas**

### ❌ Error: "MongooseServerSelectionError"

**Causa común:** MongoDB no está ejecutándose o URI incorrecta

**Soluciones:**

#### 1. **MongoDB Local**
```bash
# Verificar si MongoDB está ejecutándose
# Windows
net start MongoDB

# macOS
brew services start mongodb-community

# Linux
sudo systemctl start mongod
sudo systemctl status mongod
```

#### 2. **Docker**
```bash
# Iniciar solo MongoDB
docker-compose up mongodb

# Ver logs
docker-compose logs mongodb
```

#### 3. **Verificar URI**
```bash
# URI debe ser exactamente:
mongodb://localhost:27017/litumstudio

# Para MongoDB con autenticación:
mongodb://usuario:password@localhost:27017/litumstudio
```

### ❌ Error: "Authentication failed"

**Causa:** Credenciales incorrectas

**Solución:**
```bash
# 1. Verificar credenciales en .env
MONGODB_URI=mongodb://litumstudio_user:PASSWORD_CORRECTO@localhost:27017/litumstudio

# 2. O usar MongoDB sin autenticación para desarrollo
MONGODB_URI=mongodb://localhost:27017/litumstudio
```

### ❌ Error: "Database connection failed"

**Pasos de debugging:**

1. **Verificar MongoDB está corriendo:**
```bash
# Conectar directamente
mongo --host localhost --port 27017

# O con Docker
docker-compose exec mongodb mongo
```

2. **Verificar variables de entorno:**
```bash
# En desarrollo
echo $MONGODB_URI

# O verificar en el código
console.log('MongoDB URI:', process.env.MONGODB_URI);
```

3. **Verificar logs del servidor:**
```bash
npm run dev
# Los logs mostrarán información detallada de conexión
```

## 🎯 **Comandos Rápidos**

### Desarrollo Local
```bash
# Usar configuración de desarrollo
npm run dev:local

# O copiar manualmente
cp .env.development .env
npm run dev
```

### Docker
```bash
# Iniciar servicios
docker-compose up mongodb

# Ver estado
docker-compose ps
```

### Producción (VPS)
```bash
# Deployment completo
npm run deploy
```

## 📝 **Archivos de Configuración**

### `.env.development` - Desarrollo Local
- MongoDB sin autenticación
- Puerto 27017 local
- Base de datos: `litumstudio`

### `.env.example` - Plantilla para Producción
- MongoDB con autenticación
- Configuración Docker/VPS
- Variables de seguridad

### `config/database.js` - Lógica de Conexión
- Manejo de diferentes entornos
- Opciones optimizadas por entorno
- Logging detallado para debugging
- Recuperación automática de errores

## 🔧 **Configuración Recomendada por Entorno**

| Entorno | MongoDB | Autenticación | Puerto | Base de datos |
|---------|---------|---------------|--------|---------------|
| **Desarrollo** | Local | No | 27017 | litumstudio |
| **Docker** | Container | Sí | 27017 | litumstudio |
| **Producción** | VPS/Cloud | Sí | 27017 | litumstudio |

## 📧 **Soporte**

Si tienes problemas de conexión:
1. Revisar logs detallados en la consola
2. Verificar que MongoDB esté ejecutándose
3. Comprobar URI en archivo `.env`
4. Contactar: litumstudio@litum3d.com

---

**LitumStudio** - Web, Apps & Digital Solutions