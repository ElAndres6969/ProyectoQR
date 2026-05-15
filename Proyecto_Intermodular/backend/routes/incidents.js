const express = require('express');
const pool = require('../services/db');
const { requireAuth } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roles');

const router = express.Router();

router.post('/', requireAuth, async (req, res) => {
  const { tipo, descripcion } = req.body;

  if (!tipo || !descripcion) {
    return res.status(400).json({ message: 'Tipo y descripción son obligatorios' });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO Incidencia (idempresa, idusuario, tipo, descripcion)
       VALUES (?, ?, ?, ?)`,
      [req.user.idempresa, req.user.idusuario, tipo, descripcion]
    );
    return res.status(201).json({ idincidencia: result.insertId, tipo, descripcion });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al crear la incidencia' });
  }
});

router.get('/', requireAuth, async (req, res) => {
  try {
    const companyClause = req.user.idrol === 1 ? '' : 'WHERE i.idempresa = ?';
    const params = req.user.idrol === 1 ? [] : [req.user.idempresa];

    const [rows] = await pool.query(
      `SELECT i.idincidencia, i.tipo, i.descripcion, i.estado, i.creado_en, i.resuelto_por, i.resuelto_en,
       u.usuario AS creador
       FROM Incidencia i
       JOIN Usuario u ON i.idusuario = u.idusuario
       ${companyClause}
       ORDER BY i.creado_en DESC`,
      params
    );

    return res.json({ incidents: rows });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al obtener incidencias' });
  }
});

router.put('/:id/resolve', requireAuth, allowRoles(1, 2), async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await pool.query(
      `UPDATE Incidencia SET estado = 'resuelta', resuelto_por = ?, resuelto_en = NOW()
       WHERE idincidencia = ?`,
      [req.user.idusuario, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Incidencia no encontrada' });
    }
    return res.json({ message: 'Incidencia resuelta' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al resolver incidencia' });
  }
});

module.exports = router;
