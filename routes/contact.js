/**
 * RUTAS DE CONTACTO - LITUMSTUDIO
 * Endpoints profesionales para formulario de contacto
 * Web, Apps & Digital Solutions
 */

const express = require('express');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const Contact = require('../models/Contact');
const emailService = require('../services/emailService');
const logger = require('../utils/logger');

const router = express.Router();

// Rate limiting específico para contacto
const contactRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 3, // máximo 3 envíos por hora
  message: {
    success: false,
    error: 'Demasiados formularios enviados. Intenta de nuevo en 1 hora.'
  }
});

// Validaciones del formulario
const contactValidation = [
  body('nombre')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('El nombre debe tener entre 2 y 50 caracteres')
    .matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/)
    .withMessage('El nombre solo puede contener letras'),
  
  body('email')
    .trim()
    .isEmail()
    .withMessage('Email inválido')
    .normalizeEmail(),
  
  body('telefono')
    .optional()
    .trim()
    .matches(/^[\+]?[\d\s\-\(\)]{9,20}$/)
    .withMessage('Teléfono inválido'),
  
  body('empresa')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('El nombre de empresa no puede exceder 100 caracteres'),
  
  body('tipoProyecto')
    .isIn(['api-rest', 'webapp-fullstack', 'ecommerce', 'cms', 'integraciones', 'consultoria', 'otro'])
    .withMessage('Tipo de proyecto inválido'),
  
  body('presupuesto')
    .isIn(['1000-3000', '3000-5000', '5000-10000', '10000+', 'consultar'])
    .withMessage('Rango de presupuesto inválido'),
  
  body('tecnologias')
    .isArray({ min: 1 })
    .withMessage('Selecciona al menos una tecnología'),
  
  body('tecnologias.*')
    .isIn(['nodejs', 'express', 'mongodb', 'mysql', 'react', 'vue', 'docker', 'aws', 'heroku', 'vercel'])
    .withMessage('Tecnología inválida'),
  
  body('descripcion')
    .trim()
    .isLength({ min: 20, max: 1000 })
    .withMessage('La descripción debe tener entre 20 y 1000 caracteres'),
  
  body('tiempoEstimado')
    .optional()
    .isIn(['1-2-semanas', '1-mes', '2-3-meses', '3-6-meses', 'mas-6-meses'])
    .withMessage('Tiempo estimado inválido'),
  
  body('prioridad')
    .isIn(['baja', 'media', 'alta', 'urgente'])
    .withMessage('Prioridad inválida')
];

/**
 * POST /api/contact
 * Enviar formulario de contacto
 */
router.post('/', contactRateLimit, contactValidation, async (req, res, next) => {
  try {
    // Verificar errores de validación
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Datos inválidos',
        details: errors.array()
      });
    }

    const {
      nombre,
      email,
      telefono,
      empresa,
      tipoProyecto,
      presupuesto,
      tecnologias,
      descripcion,
      tiempoEstimado,
      prioridad
    } = req.body;

    // Crear contacto en base de datos
    const newContact = new Contact({
      nombre,
      email,
      telefono,
      empresa,
      tipoProyecto,
      presupuesto,
      tecnologias,
      descripcion,
      tiempoEstimado,
      prioridad,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      fechaCreacion: new Date()
    });

    await newContact.save();

    // Enviar emails de notificación y auto-respuesta
    try {
      // Enviar notificación al admin
      await emailService.sendContactNotification(newContact.toObject());
      
      // Enviar auto-respuesta al cliente
      await emailService.sendAutoReply(email, nombre, newContact.toObject());
      
      logger.logSuccess('Emails enviados correctamente', {
        contactId: newContact._id,
        adminNotification: true,
        clientAutoReply: true
      });
    } catch (emailError) {
      logger.error('Error enviando emails:', emailError);
      // No fallar la request si el email falla, pero registrar el error
    }

    logger.logSuccess('Nuevo contacto recibido', {
      id: newContact._id,
      nombre,
      email,
      tipoProyecto,
      presupuesto
    });

    res.status(201).json({
      success: true,
      message: '¡Formulario enviado correctamente! Te contactaré pronto.',
      contactId: newContact._id
    });

  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/contact/stats
 * Estadísticas de contactos (público)
 */
router.get('/stats', async (req, res, next) => {
  try {
    const stats = await Contact.aggregate([
      {
        $group: {
          _id: null,
          totalContactos: { $sum: 1 },
          promedioPresupuesto: { $avg: '$presupuestoNumerico' },
          tiposProyecto: { $push: '$tipoProyecto' },
          tecnologiasMasUsadas: { $push: '$tecnologias' }
        }
      }
    ]);

    const result = stats[0] || {
      totalContactos: 0,
      promedioPresupuesto: 0,
      tiposProyecto: [],
      tecnologiasMasUsadas: []
    };

    // Procesar tecnologías más usadas
    const tecnologiasFlat = result.tecnologiasMasUsadas.flat();
    const tecnologiasCount = {};
    tecnologiasFlat.forEach(tech => {
      tecnologiasCount[tech] = (tecnologiasCount[tech] || 0) + 1;
    });

    // Top 5 tecnologías
    const topTecnologias = Object.entries(tecnologiasCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([tech, count]) => ({ tecnologia: tech, count }));

    res.json({
      success: true,
      data: {
        totalContactos: result.totalContactos,
        promedioPresupuesto: Math.round(result.promedioPresupuesto || 0),
        topTecnologias,
        ultimaActualizacion: new Date().toISOString()
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/contact/validate
 * Validar datos del formulario sin enviar
 */
router.post('/validate', contactValidation, (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      valid: false,
      errors: errors.array()
    });
  }

  res.json({
    success: true,
    valid: true,
    message: 'Datos válidos'
  });
});

module.exports = router;