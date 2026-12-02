const ProductoModel = require('../models/productoModel');

exports.mostrarMenu = async (req, res) => {
  try {
    const productos = await ProductoModel.obtenerTodos();
    const categorias = [...new Set(productos.map(p => p.categoria))];
    res.render('menu', { titulo: 'Menú', productos, categorias });
  } catch (err) {
    console.error(err);
    res.status(500).render('error', {
      titulo: 'Error',
      mensaje: 'No se pudo cargar el menú. Revisa que MySQL esté encendido.',
    });
  }
};
