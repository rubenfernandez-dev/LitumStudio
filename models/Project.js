/**
 * MODELO PROJECT - LITUMSTUDIO
 * Schema de MongoDB para gestión del portfolio de proyectos
 * Web, Apps & Digital Solutions
 */

const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  // Información básica del proyecto
  titulo: {
    type: String,
    required: [true, 'El título es requerido'],
    trim: true,
    maxLength: [100, 'El título no puede exceder 100 caracteres']
  },
  
  descripcionCorta: {
    type: String,
    required: [true, 'La descripción corta es requerida'],
    trim: true,
    maxLength: [200, 'La descripción corta no puede exceder 200 caracteres']
  },
  
  descripcionCompleta: {
    type: String,
    required: [true, 'La descripción completa es requerida'],
    trim: true,
    maxLength: [2000, 'La descripción completa no puede exceder 2000 caracteres']
  },
  
  // Categorización
  categoria: {
    type: String,
    required: [true, 'La categoría es requerida'],
    enum: {
      values: ['api-rest', 'webapp-fullstack', 'ecommerce', 'cms', 'integraciones', 'mobile-app', 'otro'],
      message: 'Categoría inválida'
    }
  },
  
  subcategoria: {
    type: String,
    trim: true
  },
  
  // Tecnologías utilizadas
  tecnologias: [{
    nombre: {
      type: String,
      required: true
    },
    version: String,
    tipo: {
      type: String,
      enum: ['frontend', 'backend', 'database', 'deployment', 'testing', 'other']
    }
  }],
  
  // Enlaces del proyecto
  enlaces: {
    demo: {
      type: String,
      match: [/^https?:\/\/.+/, 'URL de demo inválida']
    },
    repositorio: {
      type: String,
      match: [/^https?:\/\/.+/, 'URL de repositorio inválida']
    },
    documentacion: {
      type: String,
      match: [/^https?:\/\/.+/, 'URL de documentación inválida']
    }
  },
  
  // Imágenes del proyecto
  imagenes: [{
    url: {
      type: String,
      required: true
    },
    alt: {
      type: String,
      required: true
    },
    tipo: {
      type: String,
      enum: ['screenshot', 'mockup', 'diagram', 'logo'],
      default: 'screenshot'
    },
    esPrincipal: {
      type: Boolean,
      default: false
    }
  }],
  
  // Información del desarrollo
  fechaInicio: {
    type: Date,
    required: true
  },
  
  fechaFinalizacion: {
    type: Date
  },
  
  duracionSemanas: {
    type: Number,
    min: 1,
    max: 104
  },
  
  // Estado del proyecto
  estado: {
    type: String,
    enum: {
      values: ['planificacion', 'desarrollo', 'testing', 'completado', 'mantenimiento', 'pausado', 'cancelado'],
      message: 'Estado inválido'
    },
    default: 'planificacion'
  },
  
  // Métricas del proyecto
  metricas: {
    lineasCodigo: {
      type: Number,
      min: 0
    },
    commits: {
      type: Number,
      min: 0
    },
    issues: {
      type: Number,
      min: 0
    },
    pullRequests: {
      type: Number,
      min: 0
    },
    tests: {
      type: Number,
      min: 0
    },
    cobertura: {
      type: Number,
      min: 0,
      max: 100
    }
  },
  
  // Características destacadas
  caracteristicas: [{
    titulo: {
      type: String,
      required: true,
      maxLength: 50
    },
    descripcion: {
      type: String,
      required: true,
      maxLength: 200
    },
    icono: String
  }],
  
  // Desafíos y soluciones
  desafios: [{
    problema: {
      type: String,
      required: true,
      maxLength: 300
    },
    solucion: {
      type: String,
      required: true,
      maxLength: 500
    }
  }],
  
  // Cliente (si aplica)
  cliente: {
    nombre: String,
    tipo: {
      type: String,
      enum: ['startup', 'pyme', 'corporativo', 'personal', 'ong', 'educativo']
    },
    industria: String,
    testimonial: {
      texto: String,
      autor: String,
      cargo: String,
      puntuacion: {
        type: Number,
        min: 1,
        max: 5
      }
    }
  },
  
  // Configuración de visualización
  esDestacado: {
    type: Boolean,
    default: false
  },
  
  esPublico: {
    type: Boolean,
    default: true
  },
  
  ordenVisualizacion: {
    type: Number,
    default: 0
  },
  
  // Tags para búsqueda
  tags: [{
    type: String,
    lowercase: true,
    trim: true
  }],
  
  // Metadata
  vistas: {
    type: Number,
    default: 0
  },
  
  fechaCreacion: {
    type: Date,
    default: Date.now
  },
  
  fechaActualizacion: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Índices para optimizar consultas
projectSchema.index({ categoria: 1 });
projectSchema.index({ estado: 1 });
projectSchema.index({ esDestacado: -1, fechaFinalizacion: -1 });
projectSchema.index({ esPublico: 1 });
projectSchema.index({ tags: 1 });
projectSchema.index({ 'tecnologias.nombre': 1 });

// Virtual para calcular duración si no está especificada
projectSchema.virtual('duracionCalculada').get(function() {
  if (this.duracionSemanas) return this.duracionSemanas;
  
  if (this.fechaInicio && this.fechaFinalizacion) {
    const diff = this.fechaFinalizacion - this.fechaInicio;
    return Math.ceil(diff / (1000 * 60 * 60 * 24 * 7)); // semanas
  }
  
  return null;
});

// Virtual para obtener la imagen principal
projectSchema.virtual('imagenPrincipal').get(function() {
  return this.imagenes.find(img => img.esPrincipal) || this.imagenes[0] || null;
});

// Virtual para obtener las tecnologías por tipo
projectSchema.virtual('tecnologiasPorTipo').get(function() {
  const tipos = {};
  this.tecnologias.forEach(tech => {
    const tipo = tech.tipo || 'other';
    if (!tipos[tipo]) tipos[tipo] = [];
    tipos[tipo].push(tech);
  });
  return tipos;
});

// Middleware para actualizar fecha de modificación
projectSchema.pre('save', function(next) {
  this.fechaActualizacion = Date.now();
  next();
});

// Método para incrementar vistas
projectSchema.methods.incrementarVistas = function() {
  this.vistas += 1;
  return this.save();
};

// Método estático para obtener proyectos destacados
projectSchema.statics.getDestacados = function(limit = 6) {
  return this.find({ 
    esDestacado: true, 
    esPublico: true 
  })
  .sort({ ordenVisualizacion: -1, fechaFinalizacion: -1 })
  .limit(limit);
};

// Método estático para obtener proyectos por categoría
projectSchema.statics.getPorCategoria = function(categoria, limit = 10) {
  return this.find({ 
    categoria: categoria, 
    esPublico: true 
  })
  .sort({ fechaFinalizacion: -1 })
  .limit(limit);
};

// Método estático para buscar proyectos
projectSchema.statics.buscar = function(query, options = {}) {
  const searchRegex = new RegExp(query, 'i');
  
  const filter = {
    esPublico: true,
    $or: [
      { titulo: searchRegex },
      { descripcionCorta: searchRegex },
      { tags: searchRegex },
      { 'tecnologias.nombre': searchRegex }
    ]
  };
  
  if (options.categoria) {
    filter.categoria = options.categoria;
  }
  
  return this.find(filter)
    .sort({ vistas: -1, fechaFinalizacion: -1 })
    .limit(options.limit || 20);
};

module.exports = mongoose.model('Project', projectSchema);