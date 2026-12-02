const db = require('../config/db');

const ReporteModel = {
  async resumen(fecha) {
    const [[r]] = await db.query(
      `SELECT COUNT(*) AS pedidos, COALESCE(SUM(total), 0) AS ganancias
         FROM pedidos
        WHERE DATE(fecha) = ? AND estado <> 'cancelado'`,
      [fecha]
    );
    const [[p]] = await db.query(
      `SELECT COALESCE(SUM(d.cantidad), 0) AS piezas
         FROM detalle_pedido d JOIN pedidos pe ON pe.id = d.pedido_id
        WHERE DATE(pe.fecha) = ? AND pe.estado <> 'cancelado'`,
      [fecha]
    );
    const pedidos = Number(r.pedidos);
    const ganancias = Number(r.ganancias);
    return {
      pedidos,
      ganancias,
      piezas: Number(p.piezas),
      promedio: pedidos ? ganancias / pedidos : 0,
    };
  },

  async masVendidos(fecha, limite = 6) {
    const [filas] = await db.query(
      `SELECT pr.nombre, pr.emoji, SUM(d.cantidad) AS cantidad, SUM(d.cantidad * d.precio_unitario) AS importe
         FROM detalle_pedido d
         JOIN pedidos pe ON pe.id = d.pedido_id
         JOIN productos pr ON pr.id = d.producto_id
        WHERE DATE(pe.fecha) = ? AND pe.estado <> 'cancelado'
        GROUP BY pr.id, pr.nombre, pr.emoji
        ORDER BY cantidad DESC, importe DESC
        LIMIT ?`,
      [fecha, limite]
    );
    return filas.map(f => ({ ...f, cantidad: Number(f.cantidad), importe: Number(f.importe) }));
  },

  async pedidosDelDia(fecha) {
    const [filas] = await db.query(
      `SELECT id, turno, nombre, total, estado, fecha
         FROM pedidos
        WHERE DATE(fecha) = ?
        ORDER BY turno DESC`,
      [fecha]
    );
    return filas;
  },

  async borrarDia(fecha) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        `DELETE d FROM detalle_pedido d JOIN pedidos p ON p.id = d.pedido_id WHERE DATE(p.fecha) = ?`,
        [fecha]
      );
      const [res] = await conn.query('DELETE FROM pedidos WHERE DATE(fecha) = ?', [fecha]);
      await conn.query('DELETE FROM turnos_dia WHERE fecha = ?', [fecha]);
      await conn.commit();
      return res.affectedRows;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },
};

module.exports = ReporteModel;
