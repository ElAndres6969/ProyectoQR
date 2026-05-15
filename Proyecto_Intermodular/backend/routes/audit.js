const express = require('express');
const pool = require('../services/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/logs', requireAuth, async (req, res) => {
  try {
    const params = [];
    const whereParts = [];

    if (req.user.idrol !== 1) {
      whereParts.push('l.idempresa = ?');
      params.push(req.user.idempresa);
    }

    if (req.query.user) {
      whereParts.push('u.usuario LIKE ?');
      params.push(`%${req.query.user.trim()}%`);
    }

    const whereClause = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT l.idlog, l.idusuario, u.usuario, l.registra, l.fecha, l.idempresa, e.nombre_empresa
       FROM logs l
       JOIN Usuario u ON l.idusuario = u.idusuario
       LEFT JOIN Empresa e ON l.idempresa = e.idempresa
       ${whereClause}
       ORDER BY l.fecha DESC
       LIMIT 200`,
      params
    );

    return res.json({ audit: rows });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al obtener los registros de auditoría' });
  }
});

module.exports = router;
