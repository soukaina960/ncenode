const express = require('express');
const router = express.Router();
const statsController = require('../controllers/statsController');
const { auth, adminAuth } = require('../middleware/auth');

// Toutes les routes nécessitent d'être authentifié en tant qu'admin
router.use(auth);
router.use(adminAuth);

// Routes principales
router.get('/', statsController.getAllStats);
router.get('/clients', statsController.getClientStats);
router.get('/factures', statsController.getFactureStats);
router.get('/produits', statsController.getProductStats);

// Route de debug
router.get('/debug', statsController.debugStats);

module.exports = router;