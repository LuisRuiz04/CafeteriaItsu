const PedidoModel = require('../models/pedidoModel');
const { ipPrincipal } = require('../config/red');
const { qrSvg } = require('../config/qr');

const SIGUIENTE = { pendiente: 'preparacion', preparacion: 'listo', listo: 'entregado' };

exports.mostrarPanel = (req, res) => {
  const url = `http://${ipPrincipal()}:${req.socket.localPort}`;
  let svg = null;
  try {
    svg = qrSvg(url);
  } catch (err) {
    console.error('No se pudo generar el QR:', err.message);
  }
  res.render('panel', { titulo: 'Pantalla de turnos', url, qrSvg: svg });
};

exports.listarPedidos = async (req, res) => {
  try {
    const pedidos = await PedidoModel.listarDelDia();
    res.json(pedidos);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'No se pudieron cargar los pedidos.' });
  }
};

exports.cambiarEstado = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { estado } = req.body;
    const actual = await PedidoModel.obtenerEstado(id);
    if (!actual) return res.status(404).json({ error: 'El pedido no existe.' });

    if (SIGUIENTE[actual] !== estado) {
      return res.status(400).json({ error: `No se puede pasar de "${actual}" a "${estado}".` });
    }
    await PedidoModel.cambiarEstado(id, estado);
    res.json({ id, estado });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'No se pudo actualizar el pedido.' });
  }
};
