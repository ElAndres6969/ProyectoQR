const express = require('express');
const pool = require('../services/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/hours', requireAuth, async (req, res) => {
  const companyFilter = req.user.idrol === 1 ? '' : 'WHERE u.idempresa = ?';
  const params = req.user.idrol === 1 ? [] : [req.user.idempresa];

  try {
    const [rows] = await pool.query(
      `SELECT u.idusuario, u.usuario, r.nombre AS rol, u.idempresa, e.nombre_empresa,
        SUM(CASE WHEN l.registra = 'entrada' THEN 1 ELSE 0 END) AS entradas,
        SUM(CASE WHEN l.registra = 'salida' THEN 1 ELSE 0 END) AS salidas,
        MIN(CASE WHEN l.registra = 'entrada' THEN l.fecha END) AS primera_entrada,
        MAX(CASE WHEN l.registra = 'salida' THEN l.fecha END) AS ultima_salida
       FROM Usuario u
       LEFT JOIN Rol r ON u.idrol = r.idrol
       LEFT JOIN Empresa e ON u.idempresa = e.idempresa
       LEFT JOIN logs l ON u.idusuario = l.idusuario
       ${companyFilter}
       GROUP BY u.idusuario, u.usuario, r.nombre, u.idempresa, e.nombre_empresa
       ORDER BY u.usuario`,
      params
    );
    return res.json({ report: rows });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al generar el reporte' });
  }
});

module.exports = router;
