const express = require('express');
const router = express.Router();
const { submitContact } = require('../controllers/emailController');
const { validateContact } = require('../middleware/validation');

// Route pour soumettre le formulaire de contact
router.post('/contact', validateContact, submitContact);

module.exports = router;