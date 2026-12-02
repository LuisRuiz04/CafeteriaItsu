const db = require('../config/db');

const PedidoModel = {
  async crear(lineas, total, nombre) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query(
        `INSERT INTO turnos_dia (fecha, ultimo) VALUES (CURDATE(), LAST_INSERT_ID(1))
         ON DUPLICATE KEY UPDATE ultimo = LAST_INSERT_ID(ultimo + 1)`
      );
      const [[{ turno }]] = await conn.query('SELECT LAST_INSERT_ID() AS turno');

      const [res] = await conn.query(
        'INSERT INTO pedidos (turno, nombre, total) VALUES (?, ?, ?)',
        [turno, nombre, total]
      );
      const pedidoId = res.insertId;

      const valores = lineas.map(l => [pedidoId, l.producto_id, l.cantidad, l.precio_unitario]);
      await conn.query(
        'INSERT INTO detalle_pedido (pedido_id, producto_id, cantidad, precio_unitario) VALUES ?',
        [valores]
      );

      await conn.commit();
      return { id: pedidoId, turno };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async obtenerPorId(id) {
    const [[pedido]] = await db.query(
      'SELECT id, turno, nombre, total, estado, estado_pago, fecha FROM pedidos WHERE id = ?',
      [id]
    );
    if (!pedido) return null;

    const [detalle] = await db.query(
      `SELECT d.cantidad, d.precio_unitario, p.nombre, p.emoji
         FROM detalle_pedido d
         JOIN productos p ON p.id = d.producto_id
        WHERE d.pedido_id = ?`,
      [id]
    );
    pedido.detalle = detalle;
    return pedido;
  },

  async listarDelDia() {
    const [pedidos] = await db.query(
      `SELECT id, turno, nombre, estado, fecha
         FROM pedidos
        WHERE DATE(fecha) = CURDATE() AND estado IN ('pendiente', 'preparacion', 'listo')
        ORDER BY turno`
    );
    if (pedidos.length === 0) return [];

    const [detalle] = await db.query(
      `SELECT d.pedido_id, d.cantidad, p.nombre, p.emoji
         FROM detalle_pedido d
         JOIN productos p ON p.id = d.producto_id
        WHERE d.pedido_id IN (?)`,
      [pedidos.map(p => p.id)]
    );
    for (const p of pedidos) p.detalle = detalle.filter(d => d.pedido_id === p.id);
    return pedidos;
  },

  async obtenerEstado(id) {
    const [[fila]] = await db.query('SELECT estado FROM pedidos WHERE id = ?', [id]);
    return fila ? fila.estado : null;
  },

  async cambiarEstado(id, estado) {
    await db.query('UPDATE pedidos SET estado = ? WHERE id = ?', [estado, id]);
  },
};

module.exports = PedidoModel;
