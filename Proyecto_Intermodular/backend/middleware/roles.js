function allowRoles(...allowed) {
  return (req, res, next) => {
    if (!req.user || !allowed.includes(req.user.idrol)) {
      return res.status(403).json({ message: 'No tiene permiso para realizar esta acción' });
    }
    next();
  };
}

module.exports = { allowRoles };
