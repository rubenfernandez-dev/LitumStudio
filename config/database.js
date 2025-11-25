/**
 * CONFIGURACIÓN DE BASE DE DATOS MONGODB
 * Conexión profesional para LitumStudio
 * Web, Apps & Digital Solutions
 */

const mongoose = require('mongoose');
const logger = require('../utils/logger');
console.log("🔎 MONGODB_URI:", process.env.MONGODB_URI);
const connectDB = async () => {
  try {
    // Configurar opciones según el entorno
    const isProduction = process.env.NODE_ENV === 'production';
    
    const options = {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      maxPoolSize: isProduction ? 10 : 5, // Menos conexiones en desarrollo
      serverSelectionTimeoutMS: isProduction ? 5000 : 10000, // Más tiempo en desarrollo
      socketTimeoutMS: 45000,
      family: 4, // Usar IPv4
      bufferCommands: false,
      bufferMaxEntries: 0
    };

    // URI de conexión - usar variable de entorno o local por defecto
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/litumstudio';
    
    // Logging para debugging
    if (!isProduction) {
      logger.info(`Intentando conectar a MongoDB: ${mongoURI.replace(/\/\/.*@/, '//***:***@')}`);
    }
    
    // Conectar a MongoDB
    const conn = await mongoose.connect(mongoURI, options);
    
    logger.info(`
    📊 MONGODB CONECTADO EXITOSAMENTE
    ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    🔗 Host: ${conn.connection.host}
    📋 Base de datos: ${conn.connection.name}
    🌐 Puerto: ${conn.connection.port}
    ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    `);

    // Configurar eventos de conexión
    mongoose.connection.on('error', (err) => {
      logger.error('Error en la conexión de MongoDB:', err);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB desconectado');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconectado');
    });

    // Manejo graceful de cierre
    process.on('SIGINT', async () => {
      try {
        await mongoose.connection.close();
        logger.info('Conexión de MongoDB cerrada correctamente');
        process.exit(0);
      } catch (err) {
        logger.error('Error al cerrar la conexión de MongoDB:', err);
        process.exit(1);
      }
    });

    return conn;

  } catch (error) {
    logger.error('❌ Error conectando a MongoDB:', error.message);
    
    // Información adicional para debugging
    if (error.code) {
      logger.error(`   Código de error: ${error.code}`);
    }
    
    if (error.name === 'MongooseServerSelectionError') {
      logger.error('   🔍 Posibles causas:');
      logger.error('     - MongoDB no está ejecutándose');
      logger.error('     - URI de conexión incorrecta');
      logger.error('     - Problemas de red o firewall');
      logger.error('     - Credenciales incorrectas');
    }
    
    // En desarrollo, dar más detalles y continuar
    if (process.env.NODE_ENV === 'development') {
      logger.warn('🔧 Para desarrollo local, asegúrate de:');
      logger.warn('   1. Tener MongoDB instalado y funcionando');
      logger.warn('   2. URI correcta en .env: mongodb://localhost:27017/litumstudio');
      logger.warn('   3. O usar Docker: docker-compose up mongodb');
      logger.warn('⚠️ Continuando en modo desarrollo sin base de datos...');
      return null;
    }
    
    // En producción, fallar completamente
    process.exit(1);
  }
};

module.exports = connectDB;