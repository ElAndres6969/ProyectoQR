const mysql = require('mysql2');

const pool = mysql.createPool({
  host: '192.168.1.193',
  port: 3306,
  user: 'invitado',
  password: 'ProyectoIntermodular-Andres007',
  database: 'PlataformaQR',
  waitForConnections: true,
  connectionLimit: 60,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  connectTimeout: 10000,
  supportBigNumbers: true,
  dateStrings: true

});