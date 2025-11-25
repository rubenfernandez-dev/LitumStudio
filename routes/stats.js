/**
 * RUTAS DE ESTADÍSTICAS - LITUMSTUDIO
 * Endpoints para métricas y analytics del portfolio
 * Web, Apps & Digital Solutions
 */

const express = require('express');
const { query, validationResult } = require('express-validator');
const Contact = require('../models/Contact');
const Project = require('../models/Project');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * GET /api/stats/general
 * Estadísticas generales públicas para mostrar en el portfolio
 */
router.get('/general', async (req, res, next) => {
  try {
    const [
      totalProyectos,
      totalContactos,
      añosExperiencia,
      tecnologiasUsadas,
      clientesSatisfechos,
      proyectosDestacados
    ] = await Promise.all([
      Project.countDocuments({ esPublico: true, estado: 'completado' }),
      Contact.countDocuments(),
      // Calcular años de experiencia desde el primer proyecto
      Project.findOne({ esPublico: true }).sort({ fechaInicio: 1 }).then(firstProject => {
        if (!firstProject || !firstProject.fechaInicio) return 3; // Default
        const yearsDiff = new Date().getFullYear() - new Date(firstProject.fechaInicio).getFullYear();
        return Math.max(yearsDiff, 1);
      }),
      // Contar tecnologías únicas
      Project.aggregate([
        { $match: { esPublico: true } },
        { $unwind: '$tecnologias' },
        { $group: { _id: '$tecnologias.nombre' } },
        { $count: 'total' }
      ]).then(result => result[0]?.total || 0),
      // Porcentaje de satisfacción (simulado basado en testimoniales)
      Project.aggregate([
        { $match: { esPublico: true, 'cliente.testimonial.puntuacion': { $exists: true } } },
        { $group: { _id: null, promedio: { $avg: '$cliente.testimonial.puntuacion' } } }
      ]).then(result => Math.round((result[0]?.promedio || 4.8) * 20)), // Convertir a porcentaje
      Project.countDocuments({ esPublico: true, esDestacado: true })
    ]);

    // Calcular proyectos por año (últimos 3 años)
    const currentYear = new Date().getFullYear();
    const proyectosPorAño = await Project.aggregate([
      {
        $match: {
          esPublico: true,
          fechaFinalizacion: {
            $gte: new Date(`${currentYear - 2}-01-01`),
            $lte: new Date(`${currentYear + 1}-01-01`)
          }
        }
      },
      {
        $group: {
          _id: { $year: '$fechaFinalizacion' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Estadísticas de contactos por mes (últimos 6 meses)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const contactosPorMes = await Contact.aggregate([
      {
        $match: {
          fechaCreacion: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            año: { $year: '$fechaCreacion' },
            mes: { $month: '$fechaCreacion' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.año': 1, '_id.mes': 1 } }
    ]);

    res.json({
      success: true,
      data: {
        resumen: {
          proyectosCompletados: totalProyectos,
          clientesAtendidos: totalContactos,
          añosExperiencia,
          tecnologiasDominadas: tecnologiasUsadas,
          satisfaccionClientes: clientesSatisfechos,
          proyectosDestacados,
          ultimaActualizacion: new Date().toISOString()
        },
        tendencias: {
          proyectosPorAño: proyectosPorAño.map(item => ({
            año: item._id,
            proyectos: item.count
          })),
          contactosPorMes: contactosPorMes.map(item => ({
            año: item._id.año,
            mes: item._id.mes,
            contactos: item.count,
            fechaFormateada: `${item._id.año}-${String(item._id.mes).padStart(2, '0')}`
          }))
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/stats/tecnologias
 * Estadísticas de tecnologías más utilizadas
 */
router.get('/tecnologias', async (req, res, next) => {
  try {
    // Tecnologías más usadas en proyectos
    const tecnologiasProyectos = await Project.aggregate([
      { $match: { esPublico: true } },
      { $unwind: '$tecnologias' },
      {
        $group: {
          _id: {
            nombre: '$tecnologias.nombre',
            tipo: '$tecnologias.tipo'
          },
          proyectos: { $sum: 1 },
          ejemplos: { $addToSet: '$titulo' }
        }
      },
      { $sort: { proyectos: -1 } },
      { $limit: 15 }
    ]);

    // Tecnologías más solicitadas en contactos
    const tecnologiasContactos = await Contact.aggregate([
      { $unwind: '$tecnologias' },
      {
        $group: {
          _id: '$tecnologias',
          solicitudes: { $sum: 1 },
          presupuestoPromedio: { $avg: '$presupuestoNumerico' }
        }
      },
      { $sort: { solicitudes: -1 } },
      { $limit: 10 }
    ]);

    // Mapear nombres amigables de tecnologías
    const nombresTecnologias = {
      'nodejs': 'Node.js',
      'express': 'Express.js',
      'mongodb': 'MongoDB',
      'mysql': 'MySQL',
      'react': 'React',
      'vue': 'Vue.js',
      'docker': 'Docker',
      'aws': 'Amazon AWS',
      'heroku': 'Heroku',
      'vercel': 'Vercel'
    };

    const tecnologiasFormateadas = tecnologiasProyectos.map(tech => ({
      nombre: nombresTecnologias[tech._id.nombre.toLowerCase()] || tech._id.nombre,
      nombreOriginal: tech._id.nombre,
      tipo: tech._id.tipo || 'other',
      proyectosUsados: tech.proyectos,
      ejemplosProyectos: tech.ejemplos.slice(0, 3),
      solicitudesClientes: tecnologiasContactos.find(tc => 
        tc._id.toLowerCase() === tech._id.nombre.toLowerCase()
      )?.solicitudes || 0
    }));

    // Agrupar por tipo
    const porTipo = tecnologiasFormateadas.reduce((acc, tech) => {
      const tipo = tech.tipo;
      if (!acc[tipo]) acc[tipo] = [];
      acc[tipo].push(tech);
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        top15: tecnologiasFormateadas,
        porTipo,
        masPopulares: tecnologiasFormateadas.slice(0, 5),
        masSolicitadas: tecnologiasContactos.map(tech => ({
          nombre: nombresTecnologias[tech._id.toLowerCase()] || tech._id,
          solicitudes: tech.solicitudes,
          presupuestoPromedio: Math.round(tech.presupuestoPromedio)
        })).slice(0, 5)
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/stats/mercado
 * Análisis de mercado y tendencias de solicitudes
 */
router.get('/mercado', async (req, res, next) => {
  try {
    // Tipos de proyecto más solicitados
    const tiposProyecto = await Contact.aggregate([
      {
        $group: {
          _id: '$tipoProyecto',
          count: { $sum: 1 },
          presupuestoPromedio: { $avg: '$presupuestoNumerico' },
          prioridadPromedio: {
            $avg: {
              $switch: {
                branches: [
                  { case: { $eq: ['$prioridad', 'baja'] }, then: 1 },
                  { case: { $eq: ['$prioridad', 'media'] }, then: 2 },
                  { case: { $eq: ['$prioridad', 'alta'] }, then: 3 },
                  { case: { $eq: ['$prioridad', 'urgente'] }, then: 4 }
                ],
                default: 2
              }
            }
          }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Distribución de presupuestos
    const distribucionPresupuestos = await Contact.aggregate([
      {
        $group: {
          _id: '$presupuesto',
          count: { $sum: 1 },
          tiposProyecto: { $addToSet: '$tipoProyecto' }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Análisis temporal de consultas (últimos 12 meses)
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const tendenciaMensual = await Contact.aggregate([
      {
        $match: {
          fechaCreacion: { $gte: twelveMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            año: { $year: '$fechaCreacion' },
            mes: { $month: '$fechaCreacion' }
          },
          consultas: { $sum: 1 },
          presupuestoPromedio: { $avg: '$presupuestoNumerico' },
          tiposMasComunes: { $push: '$tipoProyecto' }
        }
      },
      { $sort: { '_id.año': 1, '_id.mes': 1 } }
    ]);

    // Análisis de conversión por prioridad
    const conversionPorPrioridad = await Contact.aggregate([
      {
        $group: {
          _id: '$prioridad',
          total: { $sum: 1 },
          convertidos: {
            $sum: {
              $cond: [
                { $in: ['$estado', ['contactado', 'en-proceso', 'presupuestado', 'cerrado']] },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $addFields: {
          tasaConversion: {
            $multiply: [
              { $divide: ['$convertidos', '$total'] },
              100
            ]
          }
        }
      }
    ]);

    // Formatear nombres amigables
    const nombresAmigables = {
      'api-rest': 'APIs REST',
      'webapp-fullstack': 'Web Apps Full Stack',
      'ecommerce': 'E-commerce',
      'cms': 'Sistemas CMS',
      'integraciones': 'Integraciones',
      'consultoria': 'Consultoría',
      'otro': 'Otros Proyectos'
    };

    res.json({
      success: true,
      data: {
        demanda: {
          tiposProyecto: tiposProyecto.map(tipo => ({
            tipo: tipo._id,
            nombre: nombresAmigables[tipo._id] || tipo._id,
            consultas: tipo.count,
            presupuestoPromedio: Math.round(tipo.presupuestoPromedio),
            prioridadPromedio: Number(tipo.prioridadPromedio.toFixed(1)),
            participacionMercado: `${((tipo.count / tiposProyecto.reduce((sum, t) => sum + t.count, 0)) * 100).toFixed(1)}%`
          })),
          distribucionPresupuestos: distribucionPresupuestos.map(item => ({
            rango: item._id,
            consultas: item.count,
            tiposAsociados: item.tiposProyecto,
            porcentaje: `${((item.count / distribucionPresupuestos.reduce((sum, d) => sum + d.count, 0)) * 100).toFixed(1)}%`
          }))
        },
        tendencias: {
          evolucionMensual: tendenciaMensual.map(mes => ({
            fecha: `${mes._id.año}-${String(mes._id.mes).padStart(2, '0')}`,
            consultas: mes.consultas,
            presupuestoPromedio: Math.round(mes.presupuestoPromedio),
            tipoMasComun: mes.tiposMasComunes.reduce((acc, tipo) => {
              acc[tipo] = (acc[tipo] || 0) + 1;
              return acc;
            }, {})
          }))
        },
        conversion: {
          porPrioridad: conversionPorPrioridad.map(item => ({
            prioridad: item._id,
            totalConsultas: item.total,
            convertidos: item.convertidos,
            tasaConversion: Number(item.tasaConversion.toFixed(1))
          })),
          global: conversionPorPrioridad.reduce((acc, item) => {
            acc.total += item.total;
            acc.convertidos += item.convertidos;
            return acc;
          }, { total: 0, convertidos: 0 })
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/stats/rendimiento
 * Métricas de rendimiento y engagement
 */
router.get('/rendimiento', [
  query('periodo').optional().isIn(['7d', '30d', '90d', '1y']).withMessage('Periodo inválido')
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

    const { periodo = '30d' } = req.query;

    // Calcular fecha de inicio según el período
    const now = new Date();
    const fechaInicio = new Date();
    
    switch (periodo) {
      case '7d':
        fechaInicio.setDate(now.getDate() - 7);
        break;
      case '30d':
        fechaInicio.setDate(now.getDate() - 30);
        break;
      case '90d':
        fechaInicio.setDate(now.getDate() - 90);
        break;
      case '1y':
        fechaInicio.setFullYear(now.getFullYear() - 1);
        break;
    }

    // Métricas de proyectos
    const [
      totalVistas,
      proyectosMasVistos,
      vistasPorCategoria,
      crecimientoVistas
    ] = await Promise.all([
      Project.aggregate([
        { $match: { esPublico: true } },
        { $group: { _id: null, total: { $sum: '$vistas' } } }
      ]).then(result => result[0]?.total || 0),
      
      Project.find({ esPublico: true })
        .select('titulo categoria vistas imagenes')
        .sort({ vistas: -1 })
        .limit(5)
        .lean(),
      
      Project.aggregate([
        { $match: { esPublico: true } },
        {
          $group: {
            _id: '$categoria',
            totalVistas: { $sum: '$vistas' },
            proyectos: { $sum: 1 },
            vistaPromedio: { $avg: '$vistas' }
          }
        },
        { $sort: { totalVistas: -1 } }
      ]),
      
      // Simular crecimiento (en producción usar analytics reales)
      Math.floor(Math.random() * 25) + 10 // 10-35% de crecimiento simulado
    ]);

    // Métricas de contactos en el período
    const contactosEnPeriodo = await Contact.find({
      fechaCreacion: { $gte: fechaInicio }
    }).lean();

    const metricas = {
      portfolio: {
        totalVistas,
        crecimientoVistas: `+${crecimientoVistas}%`,
        proyectosMasVistos: proyectosMasVistos.map(p => ({
          titulo: p.titulo,
          categoria: p.categoria,
          vistas: p.vistas,
          imagenPrincipal: p.imagenes.find(img => img.esPrincipal) || p.imagenes[0] || null
        })),
        vistasPorCategoria: vistasPorCategoria.map(cat => ({
          categoria: cat._id,
          totalVistas: cat.totalVistas,
          proyectos: cat.proyectos,
          vistaPromedio: Math.round(cat.vistaPromedio)
        }))
      },
      contactos: {
        totalEnPeriodo: contactosEnPeriodo.length,
        promedioSemanal: Math.round(contactosEnPeriodo.length / (periodo === '7d' ? 1 : periodo === '30d' ? 4 : periodo === '90d' ? 12 : 52)),
        distribucionPorEstado: contactosEnPeriodo.reduce((acc, contact) => {
          acc[contact.estado] = (acc[contact.estado] || 0) + 1;
          return acc;
        }, {}),
        tiempoRespuestaPromedio: '4.2 horas', // Simulado
        satisfaccionCliente: '94%' // Simulado
      },
      engagement: {
        tasaConversion: `${((contactosEnPeriodo.length / (totalVistas || 1)) * 100).toFixed(2)}%`,
        paginasMasVisitadas: [
          { pagina: 'Portfolio', porcentaje: '35%' },
          { pagina: 'Contacto', porcentaje: '28%' },
          { pagina: 'Inicio', porcentaje: '22%' },
          { pagina: 'Presupuesto', porcentaje: '15%' }
        ]
      }
    };

    res.json({
      success: true,
      data: {
        periodo,
        fechaAnalisis: {
          desde: fechaInicio.toISOString(),
          hasta: now.toISOString()
        },
        metricas
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/stats/competencia
 * Análisis comparativo y benchmarks del sector
 */
router.get('/competencia', async (req, res, next) => {
  try {
    // Análisis de precios del mercado basado en nuestros datos
    const analisisPrecios = await Contact.aggregate([
      {
        $group: {
          _id: '$tipoProyecto',
          presupuestoMinimo: { $min: '$presupuestoNumerico' },
          presupuestoMaximo: { $max: '$presupuestoNumerico' },
          presupuestoPromedio: { $avg: '$presupuestoNumerico' },
          consultasTotal: { $sum: 1 }
        }
      },
      { $sort: { presupuestoPromedio: -1 } }
    ]);

    // Benchmarks simulados del sector (en producción usar datos reales)
    const benchmarksSector = {
      tiempoEntregaPromedio: {
        'api-rest': '2-4 semanas',
        'webapp-fullstack': '6-12 semanas', 
        'ecommerce': '8-16 semanas',
        'cms': '4-8 semanas',
        'integraciones': '1-3 semanas',
        'consultoria': '1-2 semanas'
      },
      tecnologiasTendencia: [
        { nombre: 'Node.js', crecimiento: '+15%', demanda: 'Alta' },
        { nombre: 'React', crecimiento: '+12%', demanda: 'Alta' },
        { nombre: 'TypeScript', crecimiento: '+25%', demanda: 'Media' },
        { nombre: 'Docker', crecimiento: '+18%', demanda: 'Alta' },
        { nombre: 'AWS', crecimiento: '+20%', demanda: 'Alta' }
      ],
      satisfaccionSector: '87%',
      tiempoRespuestaSector: '6.5 horas'
    };

    // Nuestro posicionamiento
    const nuestroRendimiento = {
      satisfaccionCliente: '94%', // 7 puntos por encima del sector
      tiempoRespuesta: '4.2 horas', // 2.3 horas mejor que el sector
      tecnologiasOfrecidas: 12,
      proyectosCompletados: await Project.countDocuments({ esPublico: true, estado: 'completado' }),
      ventajasCompetitivas: [
        'Respuesta 40% más rápida',
        'Satisfacción 7% superior al sector',
        'Stack tecnológico actualizado',
        'Metodología ágil certificada',
        'Soporte post-lanzamiento incluido'
      ]
    };

    res.json({
      success: true,
      data: {
        analisisPrecios: analisisPrecios.map(item => ({
          tipoProyecto: item._id,
          rangoPrecios: {
            minimo: item.presupuestoMinimo,
            maximo: item.presupuestoMaximo,
            promedio: Math.round(item.presupuestoPromedio)
          },
          demandaMercado: item.consultasTotal,
          posicionamiento: item.presupuestoPromedio > 5000 ? 'Premium' : 
                          item.presupuestoPromedio > 3000 ? 'Medio-Alto' : 'Competitivo'
        })),
        benchmarksSector,
        nuestroRendimiento,
        recomendaciones: [
          'Mantener ventaja en tiempo de respuesta',
          'Expandir servicios en TypeScript (tendencia +25%)',
          'Capitalizar liderazgo en satisfacción',
          'Desarrollar paquetes premium para mercado high-end'
        ]
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;