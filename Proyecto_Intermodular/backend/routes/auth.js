const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../services/db');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email y contraseña son obligatorios' });
  }

  try {
    const [rows] = await pool.query(
      `SELECT u.idusuario, u.usuario, u.email, u.hash_pass, u.idrol, u.idempresa, r.nombre AS rol_nombre, e.nombre_empresa
       FROM Usuario u
       JOIN Rol r ON u.idrol = r.idrol
       LEFT JOIN Empresa e ON u.idempresa = e.idempresa
       WHERE u.email = ?`,
      [email]
    );
    console.log ([rows]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Credenciales incorrectas' });
    }

    const user = rows[0];
    const validPassword = await bcrypt.compare(password, user.hash_pass);

    if (!validPassword) {
      return res.status(401).json({ message: 'Credenciales incorrectas' });
    }

    const payload = {
      idusuario: user.idusuario,
      usuario: user.usuario,
      email: user.email,
      idrol: user.idrol,
      rol_nombre: user.rol_nombre,
      idempresa: user.idempresa,
      nombre_empresa: user.nombre_empresa,
    };

    const token = signToken(payload);
    return res.json({ token, user: payload });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error interno del servidor' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.idusuario, u.usuario, u.email, u.idrol, u.idempresa, r.nombre AS rol_nombre, e.nombre_empresa
       FROM Usuario u
       JOIN Rol r ON u.idrol = r.idrol
       LEFT JOIN Empresa e ON u.idempresa = e.idempresa
       WHERE u.idusuario = ?`,
      [req.user.idusuario]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    return res.json({ user: rows[0] });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error interno del servidor' });
  }
});

module.exports = router;
