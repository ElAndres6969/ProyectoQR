const express = require('express');
const pool = require('../services/db');
const { requireAuth } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roles');

const router = express.Router();
const PAGE_SIZE = 10;

router.get('/', requireAuth, allowRoles(1), async (req, res) => {
  const search = (req.query.search || '').trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  const searchParam = `%${search}%`;

  try {
    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM Empresa WHERE nombre_empresa LIKE ?`,
      [searchParam]
    );
    const total = countRows[0]?.total || 0;
    const offset = (page - 1) * PAGE_SIZE;

    const [companies] = await pool.query(
      `SELECT idempresa, nombre_empresa FROM Empresa
       WHERE nombre_empresa LIKE ?
       ORDER BY nombre_empresa
       LIMIT ? OFFSET ?`,
      [searchParam, PAGE_SIZE, offset]
    );

    return res.json({ companies, total, page, pageSize: PAGE_SIZE, pages: Math.ceil(total / PAGE_SIZE) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al buscar empresas' });
  }
});

router.post('/', requireAuth, allowRoles(1), async (req, res) => {
  const { nombre_empresa } = req.body;
  if (!nombre_empresa) {
    return res.status(400).json({ message: 'El nombre de la empresa es obligatorio' });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO Empresa (nombre_empresa) VALUES (?)`,
      [nombre_empresa]
    );
    return res.status(201).json({ idempresa: result.insertId, nombre_empresa });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al crear la empresa' });
  }
});

router.post('/with-admin', requireAuth, allowRoles(1), async (req, res) => {
  const { nombre_empresa, usuario, email, password } = req.body;
  if (!nombre_empresa || !usuario || !email || !password) {
    return res.status(400).json({ message: 'Todos los campos son obligatorios' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [companyResult] = await connection.query(
      `INSERT INTO Empresa (nombre_empresa) VALUES (?)`,
      [nombre_empresa]
    );
    const idempresa = companyResult.insertId;

    const [existing] = await connection.query(
      `SELECT idusuario FROM Usuario WHERE email = ?`,
      [email]
    );
    if (existing.length > 0) {
      await connection.rollback();
      return res.status(409).json({ message: 'Ya existe un usuario con ese email' });
    }

    const bcrypt = require('bcrypt');
    const hash = await bcrypt.hash(password, 10);
    const [userResult] = await connection.query(
      `INSERT INTO Usuario (usuario, email, idempresa, idrol, hash_pass)
       VALUES (?, ?, ?, 2, ?)`,
      [usuario, email, idempresa, hash]
    );

    await connection.commit();
    return res.status(201).json({
      idempresa,
      idusuario: userResult.insertId,
      usuario,
      email,
      idrol: 2,
    });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    return res.status(500).json({ message: 'Error al crear empresa y administrador' });
  } finally {
    connection.release();
  }
});

router.put('/:id', requireAuth, allowRoles(1), async (req, res) => {
  const idempresa = Number(req.params.id);
  const { nombre_empresa } = req.body;

  if (!nombre_empresa) {
    return res.status(400).json({ message: 'El nombre de la empresa es obligatorio' });
  }

  try {
    const [result] = await pool.query(
      `UPDATE Empresa SET nombre_empresa = ? WHERE idempresa = ?`,
      [nombre_empresa, idempresa]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Empresa no encontrada' });
    }
    return res.json({ idempresa, nombre_empresa });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al actualizar la empresa' });
  }
});

router.delete('/:id', requireAuth, allowRoles(1), async (req, res) => {
  const idempresa = Number(req.params.id);
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [companyRows] = await connection.query(
      'SELECT idempresa FROM Empresa WHERE idempresa = ?',
      [idempresa]
    );
    if (companyRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Empresa no encontrada' });
    }

    await connection.query('DELETE FROM Usuario WHERE idempresa = ?', [idempresa]);
    const [result] = await connection.query('DELETE FROM Empresa WHERE idempresa = ?', [idempresa]);

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Empresa no encontrada' });
    }

    await connection.commit();
    return res.json({ message: 'Empresa y usuarios eliminados correctamente' });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    return res.status(500).json({ message: 'Error al eliminar la empresa' });
  } finally {
    connection.release();
  }
});

module.exports = router;
