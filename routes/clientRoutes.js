// routes/clientRoutes.js
const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');
const { auth, adminAuth } = require('../middleware/auth');

// Vérifions que tout est bien importé
console.log('✅ clientController chargé:', Object.keys(clientController));
console.log('✅ auth middleware chargé');

// Toutes les routes nécessitent d'être authentifié en tant qu'admin
router.use(auth);
router.use(adminAuth);

// Routes principales
router.get('/', clientController.getClients);
router.get('/search', clientController.searchClients);
router.get('/:id', clientController.getClientById);
router.post('/', clientController.createClient);
router.put('/:id', clientController.updateClient);
router.delete('/:id', clientController.deleteClient);
router.patch('/:id/statut', clientController.toggleClientStatus);
router.post('/:id/notes', clientController.addNoteToClient);

module.exports = router;