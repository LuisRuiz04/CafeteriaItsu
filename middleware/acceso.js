const limpiar = (ip = '') => ip.replace('::ffff:', '');

function esComputadoraServidor(req) {
  const remota = limpiar(req.socket.remoteAddress);
  const local = limpiar(req.socket.localAddress);
  return remota === '127.0.0.1' || remota === '::1' || remota === local;
}

exports.soloCafeteria = (req, res, next) => {
  if (esComputadoraServidor(req)) return next();
  if (req.path.startsWith('/api/')) return res.status(403).json({ error: 'Acceso solo para la cafetería.' });
  res.status(403).render('error', {
    titulo: 'Acceso restringido',
    mensaje: 'El panel solo se puede abrir desde la computadora de la cafetería.',
  });
};

exports.soloAlumnos = (req, res, next) => {
  if (!esComputadoraServidor(req)) return next();
  if (req.method !== 'GET') return res.status(403).json({ error: 'Los pedidos se hacen desde el celular.' });
  res.redirect('/panel');
};
