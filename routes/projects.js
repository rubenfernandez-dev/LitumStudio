/**
 * RUTAS DE PROYECTOS - LITUMSTUDIO
 * Endpoints para gestión del portfolio de proyectos
 * Web, Apps & Digital Solutions
 */

const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Project = require('../models/Project');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * GET /api/projects
 * Obtener proyectos públicos con filtros y paginación
 */
router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Página debe ser un número positivo'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Límite debe ser entre 1 y 50'),
  query('categoria').optional().isIn(['api-rest', 'webapp-fullstack', 'ecommerce', 'cms', 'integraciones', 'mobile-app', 'otro']),
  query('tecnologia').optional().isString().trim(),
  query('destacados').optional().isBoolean(),
  query('search').optional().isString().trim().isLength({ max: 100 })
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
      limit = 12,
      categoria,
      tecnologia,
      destacados,
      search
    } = req.query;

    // Construir filtros
    const filters = { esPublico: true };
    
    if (categoria) filters.categoria = categoria;
    if (destacados === 'true') filters.esDestacado = true;
    
    if (tecnologia) {
      filters['tecnologias.nombre'] = { $regex: tecnologia, $options: 'i' };
    }
    
    if (search) {
      filters.$or = [
        { titulo: { $regex: search, $options: 'i' } },
        { descripcionCorta: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } },
        { 'tecnologias.nombre': { $regex: search, $options: 'i' } }
      ];
    }

    // Ejecutar consulta
    const skip = (page - 1) * limit;
    const projects = await Project.find(filters)
      .select('-__v -fechaActualizacion')
      .sort({ esDestacado: -1, ordenVisualizacion: -1, fechaFinalizacion: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await Project.countDocuments(filters);
    const totalPages = Math.ceil(total / limit);

    // Incrementar vistas para proyectos mostrados
    const projectIds = projects.map(p => p._id);
    await Project.updateMany(
      { _id: { $in: projectIds } },
      { $inc: { vistas: 1 } }
    );

    res.json({
      success: true,
      data: {
        projects: projects.map(project => ({
          ...project,
          imagenPrincipal: project.imagenes.find(img => img.esPrincipal) || project.imagenes[0] || null,
          tecnologiasResumen: project.tecnologias.slice(0, 4),
          fechaFormateada: project.fechaFinalizacion ? 
            new Date(project.fechaFinalizacion).getFullYear() : 
            'En desarrollo'
        })),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        },
        filtros: {
          categoria,
          tecnologia,
          destacados: destacados === 'true',
          search
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/projects/destacados
 * Obtener proyectos destacados para la homepage
 */
router.get('/destacados', async (req, res, next) => {
  try {
    const { limit = 6 } = req.query;

    const projects = await Project.getDestacados(parseInt(limit));

    res.json({
      success: true,
      data: projects.map(project => ({
        _id: project._id,
        titulo: project.titulo,
        descripcionCorta: project.descripcionCorta,
        categoria: project.categoria,
        imagenPrincipal: project.imagenes.find(img => img.esPrincipal) || project.imagenes[0] || null,
        tecnologias: project.tecnologias.slice(0, 3),
        enlaces: project.enlaces,
        vistas: project.vistas,
        fechaFormateada: project.fechaFinalizacion ? 
          new Date(project.fechaFinalizacion).getFullYear() : 
          'En desarrollo'
      }))
    });

  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/projects/categorias
 * Obtener estadísticas por categorías
 */
router.get('/categorias', async (req, res, next) => {
  try {
    const categorias = await Project.aggregate([
      { $match: { esPublico: true } },
      {
        $group: {
          _id: '$categoria',
          count: { $sum: 1 },
          proyectos: {
            $push: {
              _id: '$_id',
              titulo: '$titulo',
              imagenPrincipal: { $arrayElemAt: ['$imagenes', 0] }
            }
          }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const categoriasFormateadas = categorias.map(cat => ({
      categoria: cat._id,
      count: cat.count,
      nombre: {
        'api-rest': 'APIs REST',
        'webapp-fullstack': 'Web Apps Full Stack',
        'ecommerce': 'E-commerce',
        'cms': 'Sistemas CMS',
        'integraciones': 'Integraciones',
        'mobile-app': 'Apps Móviles',
        'otro': 'Otros Proyectos'
      }[cat._id] || cat._id,
      proyectosMuestra: cat.proyectos.slice(0, 3)
    }));

    res.json({
      success: true,
      data: categoriasFormateadas
    });

  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/projects/tecnologias
 * Obtener tecnologías más utilizadas
 */
router.get('/tecnologias', async (req, res, next) => {
  try {
    const tecnologias = await Project.aggregate([
      { $match: { esPublico: true } },
      { $unwind: '$tecnologias' },
      {
        $group: {
          _id: {
            nombre: '$tecnologias.nombre',
            tipo: '$tecnologias.tipo'
          },
          count: { $sum: 1 },
          proyectos: { $addToSet: '$titulo' }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 20 }
    ]);

    const tecnologiasFormateadas = tecnologias.map(tech => ({
      nombre: tech._id.nombre,
      tipo: tech._id.tipo || 'other',
      count: tech.count,
      proyectosEjemplo: tech.proyectos.slice(0, 3)
    }));

    // Agrupar por tipo
    const porTipo = tecnologiasFormateadas.reduce((acc, tech) => {
      if (!acc[tech.tipo]) acc[tech.tipo] = [];
      acc[tech.tipo].push(tech);
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        todas: tecnologiasFormateadas,
        porTipo
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/projects/:id
 * Obtener detalles completos de un proyecto
 */
router.get('/:id', async (req, res, next) => {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      esPublico: true
    }).lean();

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Proyecto no encontrado'
      });
    }

    // Incrementar vistas
    await Project.findByIdAndUpdate(req.params.id, { $inc: { vistas: 1 } });

    // Obtener proyectos relacionados
    const proyectosRelacionados = await Project.find({
      _id: { $ne: project._id },
      categoria: project.categoria,
      esPublico: true
    })
    .limit(3)
    .select('titulo descripcionCorta imagenes categoria tecnologias')
    .lean();

    // Formatear datos del proyecto
    const projectData = {
      ...project,
      imagenPrincipal: project.imagenes.find(img => img.esPrincipal) || project.imagenes[0] || null,
      tecnologiasPorTipo: project.tecnologias.reduce((acc, tech) => {
        const tipo = tech.tipo || 'other';
        if (!acc[tipo]) acc[tipo] = [];
        acc[tipo].push(tech);
        return acc;
      }, {}),
      duracionCalculada: project.fechaInicio && project.fechaFinalizacion ?
        Math.ceil((new Date(project.fechaFinalizacion) - new Date(project.fechaInicio)) / (1000 * 60 * 60 * 24 * 7)) :
        project.duracionSemanas,
      fechaFormateada: {
        inicio: project.fechaInicio ? new Date(project.fechaInicio).toLocaleDateString('es-ES') : null,
        finalizacion: project.fechaFinalizacion ? new Date(project.fechaFinalizacion).toLocaleDateString('es-ES') : null
      },
      proyectosRelacionados: proyectosRelacionados.map(rel => ({
        ...rel,
        imagenPrincipal: rel.imagenes.find(img => img.esPrincipal) || rel.imagenes[0] || null
      }))
    };

    res.json({
      success: true,
      data: projectData
    });

  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/projects/buscar
 * Búsqueda avanzada de proyectos
 */
router.post('/buscar', [
  body('query').optional().isString().trim().isLength({ max: 100 }),
  body('filtros').optional().isObject(),
  body('ordenar').optional().isIn(['reciente', 'antiguo', 'vistas', 'alfabetico'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Parámetros de búsqueda inválidos',
        details: errors.array()
      });
    }

    const { query: searchQuery, filtros = {}, ordenar = 'reciente' } = req.body;

    // Construir filtros de búsqueda
    const filters = { esPublico: true };

    if (searchQuery) {
      filters.$text = { $search: searchQuery };
    }

    if (filtros.categorias && filtros.categorias.length > 0) {
      filters.categoria = { $in: filtros.categorias };
    }

    if (filtros.tecnologias && filtros.tecnologias.length > 0) {
      filters['tecnologias.nombre'] = { $in: filtros.tecnologias };
    }

    if (filtros.fechaDesde || filtros.fechaHasta) {
      filters.fechaFinalizacion = {};
      if (filtros.fechaDesde) filters.fechaFinalizacion.$gte = new Date(filtros.fechaDesde);
      if (filtros.fechaHasta) filters.fechaFinalizacion.$lte = new Date(filtros.fechaHasta);
    }

    // Definir ordenamiento
    let sortOptions = {};
    switch (ordenar) {
      case 'reciente':
        sortOptions = { fechaFinalizacion: -1, fechaCreacion: -1 };
        break;
      case 'antiguo':
        sortOptions = { fechaFinalizacion: 1, fechaCreacion: 1 };
        break;
      case 'vistas':
        sortOptions = { vistas: -1 };
        break;
      case 'alfabetico':
        sortOptions = { titulo: 1 };
        break;
    }

    const projects = await Project.find(filters)
      .select('-__v')
      .sort(sortOptions)
      .limit(50)
      .lean();

    res.json({
      success: true,
      data: {
        resultados: projects.length,
        proyectos: projects.map(project => ({
          ...project,
          imagenPrincipal: project.imagenes.find(img => img.esPrincipal) || project.imagenes[0] || null,
          relevancia: searchQuery ? 
            (project.titulo.toLowerCase().includes(searchQuery.toLowerCase()) ? 'alta' : 'media') : 
            'normal'
        })),
        filtrosAplicados: filtros,
        ordenamiento: ordenar
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;