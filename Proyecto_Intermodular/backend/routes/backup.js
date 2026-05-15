const express = require('express');
const path = require('path');
const fs = require('fs');
const { requireAuth } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roles');
const { createBackup, restoreBackup, listBackups, BACKUP_DIR, ensureBackupDir } = require('../services/backup');

const router = express.Router();

router.get('/list', requireAuth, allowRoles(1), async (req, res) => {
  try {
    const backups = await listBackups();
    res.json({ backups });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/create', requireAuth, allowRoles(1), async (req, res) => {
  try {
    const filename = await createBackup();
    res.status(201).json({ message: 'Backup creado correctamente', filename });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/restore', requireAuth, allowRoles(1), async (req, res) => {
  try {
    const { filename } = req.body;
    if (!filename) {
      return res.status(400).json({ error: 'Debe indicar el nombre del backup a restaurar.' });
    }

    const backups = await listBackups();
    if (!backups.includes(filename)) {
      return res.status(404).json({ error: 'Backup no encontrado.' });
    }

    await restoreBackup(filename);
    res.json({ message: 'Restauración completada correctamente' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/download', requireAuth, allowRoles(1), async (req, res) => {
  try {
    const { filename } = req.query;
    if (!filename) {
      return res.status(400).json({ error: 'Debe indicar el nombre del archivo.' });
    }

    await ensureBackupDir();
    const filePath = path.join(BACKUP_DIR, path.basename(filename));

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Archivo no encontrado.' });
    }

    res.download(filePath);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
