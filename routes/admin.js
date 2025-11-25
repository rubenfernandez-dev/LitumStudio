/**
 * RUTAS DE ADMINISTRACIÓN - LITUMSTUDIO
 * Endpoints para gestión administrativa del portfolio
 */

const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Contact = require('../models/Contact');
const emailService = require('../services/emailService');
const logger = require('../utils/logger');

const router = express.Router();

// Middleware de autenticación básica (expandir en producción)
const basicAuth = (req, res, next) => {
  const auth = req.headers.authorization;
  
  if (!auth || !auth.startsWith('Basic ')) {
    res.set('WWW-Authenticate', 'Basic realm="Admin Area"');
    return res.status(401).json({ 
      success: false, 
      error: 'Acceso no autorizado' 
    });
  }
  
  const credentials = Buffer.from(auth.slice(6), 'base64').toString().split(':');
  const username = credentials[0];
  const password = credentials[1];
  
  // Credenciales básicas (usar JWT en producción)
  if (username === 'admin' && password === process.env.ADMIN_PASSWORD || 'litumstudio123') {
    next();
  } else {
    res.set('WWW-Authenticate', 'Basic realm="Admin Area"');
    return res.status(401).json({ 
      success: false, 
      error: 'Credenciales incorrectas' 
    });
  }
};

/**
 * GET /api/admin/contacts
 * Listar todos los contactos con paginación y filtros
 */
router.get('/contacts', basicAuth, [
  query('page').optional().isInt({ min: 1 }).withMessage('Página debe ser un número positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Límite debe ser entre 1 y 100'),
  query('estado').optional().isIn(['nuevo', 'contactado', 'en-proceso', 'presupuestado', 'cerrado', 'rechazado']),
  query('tipoProyecto').optional().isIn(['api-rest', 'webapp-fullstack', 'ecommerce', 'cms', 'integraciones', 'consultoria', 'otro']),
  query('prioridad').optional().isIn(['baja', 'media', 'alta', 'urgente'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Parámetros inválidos',
        details: errors.array()
      });
    }

    const {
      page = 1,
      limit = 20,
      estado,
      tipoProyecto,
      prioridad,
      search
    } = req.query;

    // Construir filtros
    const filters = {};
    if (estado) filters.estado = estado;
    if (tipoProyecto) filters.tipoProyecto = tipoProyecto;
    if (prioridad) filters.prioridad = prioridad;
    
    if (search) {
      filters.$or = [
        { nombre: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { empresa: { $regex: search, $options: 'i' } },
        { descripcion: { $regex: search, $options: 'i' } }
      ];
    }

    // Ejecutar consulta con paginación
    const skip = (page - 1) * limit;
    const contacts = await Contact.find(filters)
      .sort({ fechaCreacion: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await Contact.countDocuments(filters);
    const totalPages = Math.ceil(total / limit);

    res.json({
      success: true,
      data: {
        contacts,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/admin/contacts/:id
 * Obtener detalles de un contacto específico
 */
router.get('/contacts/:id', basicAuth, async (req, res, next) => {
  try {
    const contact = await Contact.findById(req.params.id);
    
    if (!contact) {
      return res.status(404).json({
        success: false,
        error: 'Contacto no encontrado'
      });
    }

    res.json({
      success: true,
      data: contact
    });

  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/admin/contacts/:id/estado
 * Actualizar estado de un contacto
 */
router.patch('/contacts/:id/estado', basicAuth, [
  body('estado')
    .isIn(['nuevo', 'contactado', 'en-proceso', 'presupuestado', 'cerrado', 'rechazado'])
    .withMessage('Estado inválido'),
  body('notasAdmin')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Las notas no pueden exceder 500 caracteres')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Datos inválidos',
        details: errors.array()
      });
    }

    const { estado, notasAdmin } = req.body;
    
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({
        success: false,
        error: 'Contacto no encontrado'
      });
    }

    // Actualizar contacto
    contact.estado = estado;
    if (notasAdmin !== undefined) {
      contact.notasAdmin = notasAdmin;
    }
    
    // Marcar como contactado si es el primer cambio de estado
    if (estado === 'contactado' && contact.estado === 'nuevo') {
      contact.fechaContacto = new Date();
    }

    await contact.save();

    logger.logSuccess('Estado de contacto actualizado', {
      contactId: contact._id,
      nuevoEstado: estado,
      email: contact.email
    });

    res.json({
      success: true,
      data: contact
    });

  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/admin/dashboard
 * Estadísticas del dashboard administrativo
 */
router.get('/dashboard', basicAuth, async (req, res, next) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));

    // Estadísticas generales
    const [
      totalContactos,
      contactosEsteMes,
      contactosEstaSemana,
      contactosHoy,
      estadisticasPorEstado,
      estadisticasPorTipo,
      presupuestoPromedio
    ] = await Promise.all([
      Contact.countDocuments(),
      Contact.countDocuments({ fechaCreacion: { $gte: startOfMonth } }),
      Contact.countDocuments({ fechaCreacion: { $gte: startOfWeek } }),
      Contact.countDocuments({ 
        fechaCreacion: { 
          $gte: new Date(new Date().setHours(0, 0, 0, 0)) 
        } 
      }),
      Contact.aggregate([
        { $group: { _id: '$estado', count: { $sum: 1 } } }
      ]),
      Contact.aggregate([
        { $group: { _id: '$tipoProyecto', count: { $sum: 1 } } }
      ]),
      Contact.aggregate([
        { $group: { _id: null, promedio: { $avg: '$presupuestoNumerico' } } }
      ])
    ]);

    // Contactos recientes (últimos 5)
    const contactosRecientes = await Contact.find()
      .sort({ fechaCreacion: -1 })
      .limit(5)
      .select('nombre email tipoProyecto estado prioridad fechaCreacion')
      .lean();

    // Tecnologías más solicitadas
    const tecnologiasMasSolicitadas = await Contact.aggregate([
      { $unwind: '$tecnologias' },
      { $group: { _id: '$tecnologias', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    res.json({
      success: true,
      data: {
        resumen: {
          totalContactos,
          contactosEsteMes,
          contactosEstaSemana,
          contactosHoy,
          presupuestoPromedio: Math.round(presupuestoPromedio[0]?.promedio || 0)
        },
        estadisticasPorEstado: estadisticasPorEstado.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        estadisticasPorTipo: estadisticasPorTipo.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        contactosRecientes,
        tecnologiasMasSolicitadas: tecnologiasMasSolicitadas.map(item => ({
          tecnologia: item._id,
          count: item.count
        }))
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/admin/email/test
 * Enviar email de prueba
 */
router.post('/email/test', basicAuth, [
  body('email').isEmail().withMessage('Email inválido')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Email inválido',
        details: errors.array()
      });
    }

    const { email } = req.body;
    
    const result = await emailService.sendTestEmail(email);
    
    res.json({
      success: true,
      message: 'Email de prueba enviado correctamente',
      messageId: result.messageId
    });

  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/admin/export/contacts
 * Exportar contactos en formato CSV
 */
router.get('/export/contacts', basicAuth, async (req, res, next) => {
  try {
    const contacts = await Contact.find().lean();
    
    // Generar CSV
    const csvHeaders = [
      'ID', 'Nombre', 'Email', 'Teléfono', 'Empresa', 
      'Tipo Proyecto', 'Presupuesto', 'Prioridad', 'Estado',
      'Tecnologías', 'Fecha Creación', 'Descripción'
    ];
    
    const csvRows = contacts.map(contact => [
      contact._id,
      contact.nombre,
      contact.email,
      contact.telefono || '',
      contact.empresa || '',
      contact.tipoProyecto,
      contact.presupuesto,
      contact.prioridad,
      contact.estado,
      contact.tecnologias.join(', '),
      contact.fechaCreacion.toISOString().split('T')[0],
      `"${contact.descripcion.replace(/"/g, '""')}"`
    ]);
    
    const csvContent = [csvHeaders.join(','), ...csvRows.map(row => row.join(','))].join('\n');
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="contactos-litumstudio-${new Date().toISOString().split('T')[0]}.csv"`);
    res.send(csvContent);

  } catch (error) {
    next(error);
  }
});

module.exports = router;