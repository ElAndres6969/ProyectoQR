const fs = require('fs').promises;
const path = require('path');
const mysql = require('mysql2/promise');
const pool = require('./db');

const BACKUP_DIR = path.join(__dirname, '..', 'backups');

async function ensureBackupDir() {
  try {
    await fs.mkdir(BACKUP_DIR, { recursive: true });
  } catch (err) {
    throw new Error(`No se pudo crear el directorio de backups: ${err.message}`);
  }
}

function getDbConfig() {
  return {
    host: process.env.DB_HOST || 'database-1.cnauqigysls3.eu-north-1.rds.amazonaws.com',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'invitado',
    password: process.env.DB_PASSWORD || 'ProyectoIntermodular-Andres007',
    database: process.env.DB_NAME || 'PlataformaQR',
    multipleStatements: true,
    supportBigNumbers: true,
    dateStrings: true,
  };
}

async function listBackups() {
  await ensureBackupDir();
  const files = await fs.readdir(BACKUP_DIR);
  return files.filter(file => file.endsWith('.sql')).sort();
}

async function createBackup() {
  await ensureBackupDir();
  const dbName = process.env.DB_DATABASE || 'PlataformaQR';
  const [tables] = await pool.query('SHOW TABLES');
  const tableNames = tables.map(row => Object.values(row)[0]);

  let sql = 'SET FOREIGN_KEY_CHECKS=0;\n';
  sql += `CREATE DATABASE IF NOT EXISTS \`${dbName}\`;\nUSE \`${dbName}\`;\n\n`;

  for (const table of tableNames) {
    const [createRows] = await pool.query(`SHOW CREATE TABLE \`${table}\``);
    const row = createRows[0];
    const createStatement = row['Create Table'] || row['Create View'] || Object.values(row)[1];
    sql += `DROP TABLE IF EXISTS \`${table}\`;\n${createStatement};\n\n`;

    const [rows] = await pool.query(`SELECT * FROM \`${table}\``);
    if (rows.length > 0) {
      const columns = Object.keys(rows[0]).map(col => `\`${col}\``).join(', ');
      const valueLines = rows.map(row => {
        const values = Object.keys(row).map(col => mysql.escape(row[col]));
        return `(${values.join(', ')})`;
      });
      sql += `INSERT INTO \`${table}\` (${columns}) VALUES\n${valueLines.join(',\n')};\n\n`;
    }
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `backup-${timestamp}.sql`;
  const filePath = path.join(BACKUP_DIR, filename);
  await fs.writeFile(filePath, sql, 'utf8');
  return filename;
}

async function restoreBackup(filename) {
  if (!filename || typeof filename !== 'string') {
    throw new Error('Nombre de backup inválido');
  }
  const filePath = path.join(BACKUP_DIR, path.basename(filename));
  const sql = await fs.readFile(filePath, 'utf8');

  const connection = await mysql.createConnection(getDbConfig());
  try {
    await connection.query('SET FOREIGN_KEY_CHECKS=0');
    await connection.query(sql);
    await connection.query('SET FOREIGN_KEY_CHECKS=1');
  } finally {
    await connection.end();
  }
}

module.exports = {
  ensureBackupDir,
  listBackups,
  createBackup,
  restoreBackup,
  BACKUP_DIR,
};
