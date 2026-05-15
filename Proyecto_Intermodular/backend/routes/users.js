const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../services/db');
const { requireAuth } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roles');

const router = express.Router();
const SALT_ROUNDS = 10;

function canCreateUser(requester, targetRole, targetCompany) {
  if (requester.idrol === 1) return true;
  if (requester.idrol === 2) {
    return targetCompany === requester.idempresa && [2, 3].includes(targetRole);
  }
  return false;
}

function canModifyUser(requester, targetUser) {
  if (requester.idrol === 1) return true;
  if (requester.idrol === 2) {
    return targetUser.idempresa === requester.idempresa && [2, 3].includes(targetUser.idrol);
  }
  return false;
}

// Crear el primer admin sin autenticación (solo funciona si no hay admins)
router.post('/first-admin/create', async (req, res) => {
  const { usuario, email, password } = req.body;

  if (!usuario || !email || !password) {
    return res.status(400).json({ message: 'Usuario, email y contraseña son obligatorios' });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: 'La contraseña debe tener al menos 6 caracteres' });
  }

  try {
    // Verificar si ya existe un admin (rol 1)
    const [admins] = await pool.query('SELECT idusuario FROM Usuario WHERE idrol = 1');
    if (admins.length > 0) {
      return res.status(403).json({ message: 'Ya existe un administrador en el sistema' });
    }

    // Verificar si el email ya existe
    const [exists] = await pool.query('SELECT idusuario FROM Usuario WHERE email = ?', [email]);
    if (exists.length > 0) {
      return res.status(409).json({ message: 'Ya existe un usuario con ese email' });
    }

    // Crear el primer admin con empresa por defecto (1)
    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const [result] = await pool.query(
      `INSERT INTO Usuario (usuario, email, idempresa, idrol, hash_pass)
       VALUES (?, ?, ?, ?, ?)`,
      [usuario, email, 1, 1, hash]
    );

    return res.status(201).json({ message: 'Administrador creado correctamente', idusuario: result.insertId });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al crear administrador' });
  }
});

router.get('/', requireAuth, async (req, res) => {
  try {
    const nameFilter = req.query.name ? `%${req.query.name.trim()}%` : null;
    const emailFilter = req.query.email ? `%${req.query.email.trim()}%` : null;
    const companyFilter = req.query.company ? `%${req.query.company.trim()}%` : null;

    if (req.user.idrol === 1) {
      const whereClauses = [];
      const params = [];

      if (nameFilter) {
        whereClauses.push('u.usuario LIKE ?');
        params.push(nameFilter);
      }
      if (emailFilter) {
        whereClauses.push('u.email LIKE ?');
        params.push(emailFilter);
      }
      if (companyFilter) {
        whereClauses.push('e.nombre_empresa LIKE ?');
        params.push(companyFilter);
      }

      const query = `SELECT u.idusuario, u.usuario, u.email, u.idrol, r.nombre AS rol_nombre, u.idempresa, e.nombre_empresa, u.ultima_entrada, u.ultima_salida
         FROM Usuario u
         JOIN Rol r ON u.idrol = r.idrol
         JOIN Empresa e ON u.idempresa = e.idempresa
         ${whereClauses.length ? 'WHERE ' + whereClauses.join(' AND ') : ''}`;

      const [users] = await pool.query(query, params);
      return res.json({ users });
    }

    if (req.user.idrol === 2) {
      const whereClauses = ['u.idempresa = ?'];
      const params = [req.user.idempresa];

      if (nameFilter) {
        whereClauses.push('u.usuario LIKE ?');
        params.push(nameFilter);
      }
      if (emailFilter) {
        whereClauses.push('u.email LIKE ?');
        params.push(emailFilter);
      }
      if (companyFilter) {
        whereClauses.push('e.nombre_empresa LIKE ?');
        params.push(companyFilter);
      }

      const query = `SELECT u.idusuario, u.usuario, u.email, u.idrol, r.nombre AS rol_nombre, u.idempresa, e.nombre_empresa, u.ultima_entrada, u.ultima_salida
         FROM Usuario u
         JOIN Rol r ON u.idrol = r.idrol
         JOIN Empresa e ON u.idempresa = e.idempresa
         WHERE ${whereClauses.join(' AND ')}`;

      const [users] = await pool.query(query, params);
      return res.json({ users });
    }

    const [user] = await pool.query(
      `SELECT u.idusuario, u.usuario, u.email, u.idrol, r.nombre AS rol_nombre, u.idempresa, e.nombre_empresa, u.ultima_entrada, u.ultima_salida
       FROM Usuario u
       JOIN Rol r ON u.idrol = r.idrol
       JOIN Empresa e ON u.idempresa = e.idempresa
       WHERE u.idusuario = ?`,
      [req.user.idusuario]
    );
    return res.json({ users: user });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al obtener usuarios' });
  }
});

router.post('/', requireAuth, allowRoles(1, 2), async (req, res) => {
  const { usuario, email, password, idempresa, idrol } = req.body;

  if (!usuario || !email || !password || !idempresa || !idrol) {
    return res.status(400).json({ message: 'Todos los campos son obligatorios' });
  }

  if (!canCreateUser(req.user, idrol, Number(idempresa))) {
    return res.status(403).json({ message: 'No puede crear usuarios con ese rol o en esa empresa' });
  }

  try {
    const [exists] = await pool.query('SELECT idusuario FROM Usuario WHERE email = ?', [email]);
    if (exists.length > 0) {
      return res.status(409).json({ message: 'Ya existe un usuario con ese email' });
    }

    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const [result] = await pool.query(
      `INSERT INTO Usuario (usuario, email, idempresa, idrol, hash_pass)
       VALUES (?, ?, ?, ?, ?)`,
      [usuario, email, idempresa, idrol, hash]
    );

    return res.status(201).json({ idusuario: result.insertId, usuario, email, idempresa, idrol });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al crear usuario' });
  }
});

router.put('/me/password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Contraseña actual y nueva son obligatorias' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ message: 'La nueva contraseña debe tener al menos 6 caracteres' });
  }

  try {
    const [rows] = await pool.query('SELECT hash_pass FROM Usuario WHERE idusuario = ?', [req.user.idusuario]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    const validPassword = await bcrypt.compare(currentPassword, rows[0].hash_pass);
    if (!validPassword) {
      return res.status(401).json({ message: 'Contraseña actual incorrecta' });
    }

    const hash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await pool.query('UPDATE Usuario SET hash_pass = ? WHERE idusuario = ?', [hash, req.user.idusuario]);

    return res.json({ message: 'Contraseña actualizada correctamente' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al cambiar contraseña' });
  }
});

router.put('/:id', requireAuth, allowRoles(1, 2), async (req, res) => {
  const idusuario = Number(req.params.id);
  const { usuario, email, password, idempresa, idrol } = req.body;

  if (!usuario || !email || !idempresa || !idrol) {
    return res.status(400).json({ message: 'Usuario, email, empresa y rol son obligatorios' });
  }

  try {
    const [targetRows] = await pool.query(
      'SELECT idusuario, idrol, idempresa FROM Usuario WHERE idusuario = ?', [idusuario]
    );
    if (targetRows.length === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    const targetUser = targetRows[0];
    if (!canModifyUser(req.user, targetUser)) {
      return res.status(403).json({ message: 'No puede modificar este usuario' });
    }

    const [emailConflict] = await pool.query(
      'SELECT idusuario FROM Usuario WHERE email = ? AND idusuario <> ?', [email, idusuario]
    );
    if (emailConflict.length > 0) {
      return res.status(409).json({ message: 'El email ya está en uso por otro usuario' });
    }

    const updateFields = [];
    const params = [];
    updateFields.push('usuario = ?'); params.push(usuario);
    updateFields.push('email = ?'); params.push(email);
    updateFields.push('idempresa = ?'); params.push(idempresa);
    updateFields.push('idrol = ?'); params.push(idrol);

    if (password) {
      const hash = await bcrypt.hash(password, SALT_ROUNDS);
      updateFields.push('hash_pass = ?');
      params.push(hash);
    }

    params.push(idusuario);
    await pool.query(
      `UPDATE Usuario SET ${updateFields.join(', ')} WHERE idusuario = ?`,
      params
    );

    return res.json({ idusuario, usuario, email, idempresa, idrol });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al actualizar usuario' });
  }
});

router.delete('/:id', requireAuth, allowRoles(1, 2), async (req, res) => {
  const idusuario = Number(req.params.id);

  try {
    const [targetRows] = await pool.query(
      'SELECT idusuario, idrol, idempresa FROM Usuario WHERE idusuario = ?', [idusuario]
    );
    if (targetRows.length === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    const targetUser = targetRows[0];
    if (req.user.idusuario === idusuario) {
      return res.status(400).json({ message: 'No puede borrarse a sí mismo' });
    }
    if (!canModifyUser(req.user, targetUser)) {
      return res.status(403).json({ message: 'No puede eliminar este usuario' });
    }

    await pool.query('DELETE FROM Usuario WHERE idusuario = ?', [idusuario]);
    return res.json({ message: 'Usuario eliminado' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al eliminar usuario' });
  }
});

module.exports = router;
