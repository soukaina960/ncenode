const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');
const { validateContact } = require('../middleware/validation');

// Route publique pour soumettre un contact
router.post('/contact', validateContact, contactController.submitContact);

// Routes admin (protéger ces routes en production)
router.get('/admin/contacts', contactController.getContacts);
router.patch('/admin/contacts/:id/read', contactController.markAsRead);

module.exports = router;