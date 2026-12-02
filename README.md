# ☕ Cafetería ITSU · Sistema de Gestión de Turnos

Aplicación web (MVC con Node.js, Express, EJS y MySQL) para que los alumnos pidan desde el celular y reciban un turno.

## Cómo correrlo

1. Abrir `database/cafeteria_itsu.sql` en MySQL Workbench (conexión `root`) y ejecutarlo completo.
2. En la terminal de VS Code, dentro de la carpeta del proyecto:
   ```
   npm install
   npm run dev
   ```
3. En la computadora: http://localhost:3000
4. En el celular (mismo Wi-Fi): la dirección `http://IP:3000` que aparece en la terminal.

Si el celular no carga, permitir Node.js en el firewall de Windows para redes privadas.

## Sprints

- **Sprint 1 (v0.1):** ver menú (HU1), armar pedido (HU2), recibir turno (HU3).
- **Sprint 2 (v0.2):** pago simulado (HU4), panel de cafetería (HU5, HU6).
- **Sprint 3 (v0.3):** estado del turno (HU7) y pruebas finales.

## Equipo

- José Luis Ruiz Rincón · Product Owner
- Abraham Raúl Gómez Marván · Scrum Master y backend
- Brandon Miguel Lucatero Farías · Frontend y QA
