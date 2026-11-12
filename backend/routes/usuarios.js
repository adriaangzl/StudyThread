const express = require('express');
const proteger = require('../middleware/proteger');

const router = express.Router();

router.get('/me', proteger, (req, res) => {
  res.json(req.usuario.toPublicJSON());
});

module.exports = router;