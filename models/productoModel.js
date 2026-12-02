const db = require('../config/db');

const ProductoModel = {
  async obtenerTodos() {
    const [filas] = await db.query(
      'SELECT id, nombre, descripcion, precio, categoria, emoji, disponible FROM productos ORDER BY categoria, nombre'
    );
    return filas;
  },

  async obtenerPorIds(ids) {
    if (ids.length === 0) return [];
    const [filas] = await db.query(
      'SELECT id, nombre, precio, disponible FROM productos WHERE id IN (?)',
      [ids]
    );
    return filas;
  },

  async crear({ nombre, descripcion, precio, categoria, emoji }) {
    const [res] = await db.query(
      'INSERT INTO productos (nombre, descripcion, precio, categoria, emoji, disponible) VALUES (?, ?, ?, ?, ?, 1)',
      [nombre, descripcion, precio, categoria, emoji]
    );
    return res.insertId;
  },

  async cambiarDisponible(id, disponible) {
    const [res] = await db.query('UPDATE productos SET disponible = ? WHERE id = ?', [disponible ? 1 : 0, id]);
    return res.affectedRows > 0;
  },
};

module.exports = ProductoModel;
