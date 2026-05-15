const express = require('express');
const crypto = require('crypto');
const pool = require('../services/db');
const { requireAuth } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roles');

const router = express.Router();

function generateToken() {
  return crypto.randomBytes(18).toString('hex');
}

router.post('/qrcode/generate', requireAuth, async (req, res) => {
  try {
    const token = generateToken();
    await pool.query('DELETE FROM QR WHERE idusuario = ?', [req.user.idusuario]);
    await pool.query(
      `INSERT INTO QR (idusuario, tokenqr) VALUES (?, ?)`,
      [req.user.idusuario, token]
    );
    return res.json({ token, expiresIn: '8h' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al generar el código QR' });
  }
});

router.get('/qrcode/me', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT idqr, tokenqr, creado_en FROM QR WHERE idusuario = ? ORDER BY creado_en DESC LIMIT 1`,
      [req.user.idusuario]
    );
    return res.json({ qr: rows[0] || null });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al obtener el QR' });
  }
});

router.post('/scan', requireAuth, allowRoles(1, 2), async (req, res) => {
  const { tokenqr, registra } = req.body;
  if (!tokenqr || !['entrada', 'salida'].includes(registra)) {
    return res.status(400).json({ message: 'Token QR y tipo de registro son obligatorios' });
  }

  try {
    const [qrRows] = await pool.query(
      `SELECT q.idusuario, q.creado_en, u.idempresa,
        TIMESTAMPDIFF(SECOND, q.creado_en, NOW()) AS age_seconds
       FROM QR q
       JOIN Usuario u ON q.idusuario = u.idusuario
       WHERE q.tokenqr = ?
       ORDER BY q.creado_en DESC
       LIMIT 1`,
      [tokenqr]
    );

    if (qrRows.length === 0) {
      return res.status(404).json({ message: 'QR no válido' });
    }

    const qr = qrRows[0];
    if (req.user.idrol !== 1 && qr.idempresa !== req.user.idempresa) {
      return res.status(403).json({ message: 'El QR no pertenece a su empresa' });
    }
    if (qr.age_seconds > 60) {
      return res.status(410).json({ message: 'QR caducado. Solicite un nuevo código.' });
    }
    const [recent] = await pool.query(
      `SELECT idlog FROM logs WHERE idusuario = ? AND registra = ? AND DATE(fecha) = CURDATE() LIMIT 1`,
      [qr.idusuario, registra]
    );

    if (recent.length > 0) {
      return res.status(409).json({ message: 'Ya existe un registro de este tipo para hoy' });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      await connection.query(
        `INSERT INTO logs (idempresa, idusuario, registra) VALUES (?, ?, ?)`,
        [qr.idempresa, qr.idusuario, registra]
      );

      const field = registra === 'entrada' ? 'ultima_entrada' : 'ultima_salida';
      const [updateResult] = await connection.query(
        `UPDATE Usuario SET ${field} = NOW() WHERE idusuario = ?`,
        [qr.idusuario]
      );

      if (updateResult.affectedRows === 0) {
        await connection.rollback();
        return res.status(500).json({ message: 'No se pudo actualizar la hora de registro' });
      }

      await connection.commit();

      const [updatedUserRows] = await pool.query(
        `SELECT idusuario, ultima_entrada, ultima_salida FROM Usuario WHERE idusuario = ?`,
        [qr.idusuario]
      );

      return res.json({
        message: 'Registro guardado',
        idusuario: qr.idusuario,
        registra,
        ultima_entrada: updatedUserRows[0]?.ultima_entrada || null,
        ultima_salida: updatedUserRows[0]?.ultima_salida || null,
      });
    } catch (error) {
      await connection.rollback();
      console.error(error);
      return res.status(500).json({ message: 'Error al procesar el escaneo' });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al procesar el escaneo' });
  }
});

module.exports = router;
