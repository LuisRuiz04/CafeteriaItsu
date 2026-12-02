const ProductoModel = require('../models/productoModel');
const ReporteModel = require('../models/reporteModel');
const EMOJIS = require('../config/emojis');

const hoy = () => new Date().toLocaleDateString('en-CA');
const fechaValida = (f) => /^\d{4}-\d{2}-\d{2}$/.test(f || '');

exports.mostrar = async (req, res) => {
  try {
    const fecha = fechaValida(req.query.fecha) ? req.query.fecha : hoy();
    const [resumen, masVendidos, pedidos, productos] = await Promise.all([
      ReporteModel.resumen(fecha),
      ReporteModel.masVendidos(fecha),
      ReporteModel.pedidosDelDia(fecha),
      ProductoModel.obtenerTodos(),
    ]);
    const categorias = [...new Set(productos.map(p => p.categoria))];
    res.render('admin', {
      titulo: 'Administrar',
      fecha, esHoy: fecha === hoy(),
      resumen, masVendidos, pedidos, productos, categorias,
      emojis: EMOJIS,
    });
  } catch (err) {
    console.error(err);
    res.status(500).render('error', { titulo: 'Error', mensaje: 'No se pudo cargar la administración.' });
  }
};

exports.crearProducto = async (req, res) => {
  try {
    const limpiar = (v) => String(v || '').replace(/\s+/g, ' ').trim();
    const nombre = limpiar(req.body.nombre);
    const descripcion = limpiar(req.body.descripcion);
    const categoria = limpiar(req.body.categoria);
    const emoji = String(req.body.emoji || '');
    const precio = Math.round(Number(req.body.precio) * 100) / 100;

    if (nombre.length < 2 || nombre.length > 60) return res.status(400).json({ error: 'El nombre debe tener de 2 a 60 letras.' });
    if (!(precio > 0 && precio <= 10000)) return res.status(400).json({ error: 'Escribe un precio válido.' });
    if (categoria.length < 2 || categoria.length > 30) return res.status(400).json({ error: 'Elige o escribe una categoría.' });
    if (descripcion.length > 150) return res.status(400).json({ error: 'La descripción es muy larga (máx. 150).' });
    if (!EMOJIS.includes(emoji)) return res.status(400).json({ error: 'Elige un emoji para el producto.' });

    const id = await ProductoModel.crear({ nombre, descripcion, precio, categoria, emoji });
    res.status(201).json({ id, nombre, descripcion, precio, categoria, emoji, disponible: 1 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'No se pudo guardar el producto.' });
  }
};

exports.cambiarDisponible = async (req, res) => {
  try {
    const ok = await ProductoModel.cambiarDisponible(Number(req.params.id), Boolean(req.body.disponible));
    if (!ok) return res.status(404).json({ error: 'El producto no existe.' });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'No se pudo actualizar el producto.' });
  }
};

exports.reiniciarHoy = async (req, res) => {
  try {
    const borrados = await ReporteModel.borrarDia(hoy());
    res.json({ borrados });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'No se pudieron borrar los pedidos.' });
  }
};
