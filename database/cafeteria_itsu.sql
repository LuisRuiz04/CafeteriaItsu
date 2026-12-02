DROP DATABASE IF EXISTS cafeteria_itsu;
CREATE DATABASE cafeteria_itsu CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cafeteria_itsu;

CREATE TABLE productos (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  nombre      VARCHAR(60)  NOT NULL,
  descripcion VARCHAR(150) NOT NULL,
  precio      DECIMAL(7,2) NOT NULL,
  categoria   VARCHAR(30)  NOT NULL,
  emoji       VARCHAR(10)  NOT NULL,
  disponible  TINYINT(1)   NOT NULL DEFAULT 1
);

CREATE TABLE turnos_dia (
  fecha  DATE PRIMARY KEY,
  ultimo INT  NOT NULL
);

CREATE TABLE pedidos (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  turno       INT          NOT NULL,
  nombre      VARCHAR(30)  NOT NULL DEFAULT 'Alumno',
  total       DECIMAL(8,2) NOT NULL,
  estado_pago ENUM('pendiente','aprobado','rechazado','reembolsado') NOT NULL DEFAULT 'pendiente',
  estado      ENUM('pendiente','preparacion','listo','entregado','cancelado') NOT NULL DEFAULT 'pendiente',
  fecha       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE detalle_pedido (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  pedido_id       INT          NOT NULL,
  producto_id     INT          NOT NULL,
  cantidad        INT          NOT NULL,
  precio_unitario DECIMAL(7,2) NOT NULL,
  FOREIGN KEY (pedido_id)   REFERENCES pedidos(id),
  FOREIGN KEY (producto_id) REFERENCES productos(id)
);

INSERT INTO productos (nombre, descripcion, precio, categoria, emoji, disponible) VALUES
('Café americano',     'Café de olla o americano, recién hecho',       25.00, 'Cafés',    '☕', 1),
('Capuchino',          'Espresso con leche espumada y canela',         35.00, 'Cafés',    '☕', 1),
('Latte de vainilla',  'Espresso, leche y jarabe de vainilla',         38.00, 'Cafés',    '🥛', 1),
('Mocha',              'Espresso con chocolate y leche',               40.00, 'Cafés',    '🍫', 1),
('Frappé de caramelo', 'Café frío con hielo, caramelo y crema batida', 45.00, 'Fríos',    '🥤', 1),
('Té chai',            'Té especiado con leche',                       30.00, 'Fríos',    '🍵', 1),
('Jugo de naranja',    'Natural, recién exprimido',                    25.00, 'Fríos',    '🍊', 1),
('Croissant',          'Croissant de mantequilla',                     28.00, 'Pan',      '🥐', 1),
('Muffin de chocolate','Con chispas de chocolate',                     25.00, 'Pan',      '🧁', 1),
('Galletas (3 pzas)',  'Galletas de avena con pasas',                  15.00, 'Pan',      '🍪', 1),
('Pay de queso',       'Rebanada de pay de queso',                     35.00, 'Pan',      '🍰', 0),
('Sándwich de jamón',  'Jamón, queso, lechuga y jitomate',             45.00, 'Comida',   '🥪', 1),
('Burrito',            'Burrito de deshebrada o frijol con queso',     40.00, 'Comida',   '🌯', 1);
