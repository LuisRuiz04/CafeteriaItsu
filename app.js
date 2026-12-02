const express = require('express');
const path = require('path');
const rutas = require('./routes');
const migrar = require('./config/migrar');
const { ipPrincipal } = require('./config/red');

const app = express();
const PUERTO = 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

app.use('/', rutas);

app.use((req, res) => {
  res.status(404).render('error', { titulo: 'No encontrado', mensaje: 'La página que buscas no existe.' });
});

async function iniciar() {
  try {
    await migrar();
  } catch (err) {
    console.error('\n   ✖ No se pudo conectar a MySQL:', err.message, '\n');
  }

  app.listen(PUERTO, '0.0.0.0', () => {
    console.log('\n☕ Cafetería ITSU corriendo\n');
    console.log(`   Pantalla (proyector):  http://localhost:${PUERTO}`);
    console.log(`   Celulares:             http://${ipPrincipal()}:${PUERTO}`);
    console.log('\n   (Los celulares deben estar en la misma red Wi-Fi)\n');
  });
}

iniciar();
