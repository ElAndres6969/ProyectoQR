const { createBackup, restoreBackup, listBackups } = require('./services/backup');

async function main() {
  const [,, command, arg] = process.argv;

  switch (command) {
    case 'create': {
      const filename = await createBackup();
      console.log(`Backup creado: ${filename}`);
      break;
    }
    case 'list': {
      const backups = await listBackups();
      if (backups.length === 0) {
        console.log('No hay backups disponibles.');
        return;
      }
      console.log('Backups disponibles:');
      backups.forEach(file => console.log(`- ${file}`));
      break;
    }
    case 'restore': {
      if (!arg) {
        console.error('Uso: node backup-cli.js restore <nombre-del-backup>');
        process.exit(1);
      }
      await restoreBackup(arg);
      console.log(`Restauración completada desde: ${arg}`);
      break;
    }
    default:
      console.log('Uso: node backup-cli.js <create|list|restore> [nombre-del-backup]');
      process.exit(1);
  }
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
