const express = require('express');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Daftarkan route per modul di sini, satu baris per modul. Contoh:
// router.use('/auth', require('./auth.routes'));

module.exports = router;
