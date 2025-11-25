/**
 * MODELO CONTACT - LITUMSTUDIO
 * Schema de MongoDB para gestión de contactos profesionales
 * Web, Apps & Digital Solutions
 */

const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
  // Información personal
  nombre: {
    type: String,
    required: [true, 'El nombre es requerido'],
    trim: true,
    minLength: [2, 'El nombre debe tener al menos 2 caracteres'],
    maxLength: [50, 'El nombre no puede exceder 50 caracteres']
  },
  
  email: {
    type: String,
    required: [true, 'El email es requerido'],
    trim: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Email inválido']
  },
  
  telefono: {
    type: String,
    trim: true,
    match: [/^[\+]?[\d\s\-\(\)]{9,20}$/, 'Teléfono inválido']
  },
  
  empresa: {
    type: String,
    trim: true,
    maxLength: [100, 'El nombre de empresa no puede exceder 100 caracteres']
  },
  
  // Información del proyecto
  tipoProyecto: {
    type: String,
    required: [true, 'El tipo de proyecto es requerido'],
    enum: {
      values: ['api-rest', 'webapp-fullstack', 'ecommerce', 'cms', 'integraciones', 'consultoria', 'otro'],
      message: 'Tipo de proyecto inválido'
    }
  },
  
  presupuesto: {
    type: String,
    required: [true, 'El presupuesto es requerido'],
    enum: {
      values: ['1000-3000', '3000-5000', '5000-10000', '10000+', 'consultar'],
      message: 'Rango de presupuesto inválido'
    }
  },
  
  presupuestoNumerico: {
    type: Number,
    default: function() {
      switch(this.presupuesto) {
        case '1000-3000': return 2000;
        case '3000-5000': return 4000;
        case '5000-10000': return 7500;
        case '10000+': return 15000;
        case 'consultar': return 5000;
        default: return 0;
      }
    }
  },
  
  tecnologias: [{
    type: String,
    enum: {
      values: ['nodejs', 'express', 'mongodb', 'mysql', 'react', 'vue', 'docker', 'aws', 'heroku', 'vercel'],
      message: 'Tecnología inválida'
    }
  }],
  
  descripcion: {
    type: String,
    required: [true, 'La descripción es requerida'],
    trim: true,
    minLength: [20, 'La descripción debe tener al menos 20 caracteres'],
    maxLength: [1000, 'La descripción no puede exceder 1000 caracteres']
  },
  
  tiempoEstimado: {
    type: String,
    enum: {
      values: ['1-2-semanas', '1-mes', '2-3-meses', '3-6-meses', 'mas-6-meses'],
      message: 'Tiempo estimado inválido'
    }
  },
  
  prioridad: {
    type: String,
    required: [true, 'La prioridad es requerida'],
    enum: {
      values: ['baja', 'media', 'alta', 'urgente'],
      message: 'Prioridad inválida'
    },
    default: 'media'
  },
  
  // Estado del contacto
  estado: {
    type: String,
    enum: {
      values: ['nuevo', 'contactado', 'en-proceso', 'presupuestado', 'cerrado', 'rechazado'],
      message: 'Estado inválido'
    },
    default: 'nuevo'
  },
  
  // Metadata
  ip: {
    type: String,
    required: true
  },
  
  userAgent: {
    type: String
  },
  
  // Fechas
  fechaCreacion: {
    type: Date,
    default: Date.now
  },
  
  fechaActualizacion: {
    type: Date,
    default: Date.now
  },
  
  fechaContacto: {
    type: Date
  },
  
  // Notas del administrador
  notasAdmin: {
    type: String,
    maxLength: [500, 'Las notas no pueden exceder 500 caracteres']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Índices para optimizar consultas
contactSchema.index({ email: 1 });
contactSchema.index({ fechaCreacion: -1 });
contactSchema.index({ estado: 1 });
contactSchema.index({ tipoProyecto: 1 });
contactSchema.index({ presupuesto: 1 });

// Virtual para obtener el nombre completo del tipo de proyecto
contactSchema.virtual('tipoProyectoNombre').get(function() {
  const tipos = {
    'api-rest': 'API REST',
    'webapp-fullstack': 'Web App Full Stack',
    'ecommerce': 'E-commerce',
    'cms': 'Sistema de Gestión de Contenidos',
    'integraciones': 'Integraciones de Sistemas',
    'consultoria': 'Consultoría Técnica',
    'otro': 'Otro'
  };
  return tipos[this.tipoProyecto] || this.tipoProyecto;
});

// Virtual para formatear presupuesto
contactSchema.virtual('presupuestoFormateado').get(function() {
  const presupuestos = {
    '1000-3000': '$1,000 - $3,000',
    '3000-5000': '$3,000 - $5,000', 
    '5000-10000': '$5,000 - $10,000',
    '10000+': '$10,000+',
    'consultar': 'A consultar'
  };
  return presupuestos[this.presupuesto] || this.presupuesto;
});

// Middleware para actualizar fecha de modificación
contactSchema.pre('save', function(next) {
  this.fechaActualizacion = Date.now();
  next();
});

// Método estático para estadísticas
contactSchema.statics.getStats = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: null,
        totalContactos: { $sum: 1 },
        promedioPresupuesto: { $avg: '$presupuestoNumerico' },
        contactosPorMes: {
          $push: {
            año: { $year: '$fechaCreacion' },
            mes: { $month: '$fechaCreacion' }
          }
        },
        tiposProyecto: { $push: '$tipoProyecto' },
        tecnologias: { $push: '$tecnologias' },
        estados: { $push: '$estado' }
      }
    }
  ]);
  
  return stats[0] || {};
};

// Método para marcar como contactado
contactSchema.methods.marcarContactado = function() {
  this.estado = 'contactado';
  this.fechaContacto = new Date();
  return this.save();
};

module.exports = mongoose.model('Contact', contactSchema);