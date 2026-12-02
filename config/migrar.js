const db = require('./db');

async function migrar() {
  const [[{ n }]] = await db.query(
    `SELECT COUNT(*) AS n FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pedidos' AND COLUMN_NAME = 'nombre'`
  );
  if (n === 0) {
    await db.query("ALTER TABLE pedidos ADD COLUMN nombre VARCHAR(30) NOT NULL DEFAULT 'Alumno' AFTER turno");
    console.log('   ✔ Base de datos actualizada: nombre del alumno en los pedidos');
  }

  const [[{ tipo }]] = await db.query(
    `SELECT COLUMN_TYPE AS tipo FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pedidos' AND COLUMN_NAME = 'estado'`
  );
  if (!tipo.includes('entregado')) {
    await db.query(
      `ALTER TABLE pedidos MODIFY estado
         ENUM('pendiente','preparacion','listo','entregado','cancelado') NOT NULL DEFAULT 'pendiente'`
    );
    console.log('   ✔ Base de datos actualizada: estado "entregado"');
  }
}

module.exports = migrar;
