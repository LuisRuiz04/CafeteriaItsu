const ProductoModel = require('../models/productoModel');
const PedidoModel = require('../models/pedidoModel');

const MAX_POR_PRODUCTO = 20;

exports.crearPedido = async (req, res) => {
  try {
    const nombre = String(req.body.nombre || '').replace(/\s+/g, ' ').trim();
    if (nombre.length < 2 || nombre.length > 30) {
      return res.status(400).json({ error: 'Escribe tu nombre (de 2 a 30 letras).' });
    }

    const items = Array.isArray(req.body.items) ? req.body.items : [];
    if (items.length === 0) {
      return res.status(400).json({ error: 'Tu pedido está vacío.' });
    }

    for (const it of items) {
      const cant = Number(it.cantidad);
      if (!Number.isInteger(cant) || cant < 1 || cant > MAX_POR_PRODUCTO) {
        return res.status(400).json({ error: 'Cantidad no válida.' });
      }
    }

    const ids = items.map(it => Number(it.id));
    const productos = await ProductoModel.obtenerPorIds(ids);
    const porId = new Map(productos.map(p => [p.id, p]));

    const lineas = [];
    let total = 0;
    for (const it of items) {
      const prod = porId.get(Number(it.id));
      if (!prod) return res.status(400).json({ error: 'Un producto ya no existe.' });
      if (!prod.disponible) return res.status(400).json({ error: `${prod.nombre} está agotado.` });
      const precio = Number(prod.precio);
      lineas.push({ producto_id: prod.id, cantidad: Number(it.cantidad), precio_unitario: precio });
      total += precio * Number(it.cantidad);
    }

    const pedido = await PedidoModel.crear(lineas, total, nombre);
    res.status(201).json(pedido);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'No se pudo registrar el pedido. Intenta de nuevo.' });
  }
};

exports.mostrarTurno = async (req, res) => {
  try {
    const pedido = await PedidoModel.obtenerPorId(Number(req.params.id));
    if (!pedido) {
      return res.status(404).render('error', { titulo: 'No encontrado', mensaje: 'Ese pedido no existe.' });
    }
    res.render('turno', { titulo: `Turno ${pedido.turno}`, pedido });
  } catch (err) {
    console.error(err);
    res.status(500).render('error', { titulo: 'Error', mensaje: 'No se pudo cargar tu turno.' });
  }
};

exports.estadoTurno = async (req, res) => {
  try {
    const estado = await PedidoModel.obtenerEstado(Number(req.params.id));
    if (!estado) return res.status(404).json({ error: 'El pedido no existe.' });
    res.json({ estado });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'No se pudo consultar el turno.' });
  }
};
