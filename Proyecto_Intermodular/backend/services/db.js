const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'database-1.cnauqigysls3.eu-north-1.rds.amazonaws.com',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'invitado',
  password: process.env.DB_PASSWORD || 'ProyectoIntermodular-Andres007',
  database: process.env.DB_NAME || 'PlataformaQR',
  waitForConnections: true,
  connectionLimit: 20,
  queueLimit: 0,
  connectTimeout: 10000,
  supportBigNumbers: true,
  dateStrings: true,
});

module.exports = pool;