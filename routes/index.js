const express = require('express');
const { soloAlumnos, soloCafeteria } = require('../middleware/acceso');
const menuController = require('../controllers/menuController');
const pedidoController = require('../controllers/pedidoController');
const panelController = require('../controllers/panelController');
const adminController = require('../controllers/adminController');

const router = express.Router();

router.get('/', soloAlumnos, menuController.mostrarMenu);
router.post('/pedidos', soloAlumnos, pedidoController.crearPedido);
router.get('/turno/:id', pedidoController.mostrarTurno);
router.get('/api/turno/:id', pedidoController.estadoTurno);

router.get('/panel', soloCafeteria, panelController.mostrarPanel);
router.get('/api/pedidos', soloCafeteria, panelController.listarPedidos);
router.patch('/api/pedidos/:id/estado', soloCafeteria, panelController.cambiarEstado);

router.get('/admin', soloCafeteria, adminController.mostrar);
router.post('/api/productos', soloCafeteria, adminController.crearProducto);
router.patch('/api/productos/:id/disponible', soloCafeteria, adminController.cambiarDisponible);
router.delete('/api/pedidos/hoy', soloCafeteria, adminController.reiniciarHoy);

module.exports = router;
