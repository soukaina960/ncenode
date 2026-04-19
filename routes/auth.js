const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Client = require('../models/Client');
const { auth } = require('../middleware/auth');

const router = express.Router();


// =============================
// 🔐 INSCRIPTION
// =============================
router.post('/inscription', async (req, res) => {
  try {
    const {
      nom,
      prenom,
      email,
      password,
      telephone,
      adresse,
      typeClient,
      newsletter
    } = req.body;

    // Vérifier si utilisateur existe
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email déjà utilisé'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Créer user
    const user = new User({
      nom,
      prenom,
      email,
      password: hashedPassword,
      telephone,
      adresse,
      role: 'client',
      estActif: true,
      dateInscription: new Date()
    });

    await user.save();

    // Créer client lié
    const client = new Client({
      userId: user._id,
      typeClient: typeClient || 'particulier',
      preferences: {
        newsletter: newsletter || false,
        notifications: true
      }
    });

    await client.save();

    // Générer token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: 'Inscription réussie',
      token,
      user: {
        id: user._id,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        role: user.role,
        telephone: user.telephone,
        adresse: user.adresse,
        estActif: user.estActif,
        dateInscription: user.dateInscription,
        clientId: client._id,
        typeClient: client.typeClient
      }
    });

  } catch (error) {
    console.error('Erreur inscription:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
});


// =============================
// 🔐 CONNEXION
// =============================
router.post('/connexion', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Email ou mot de passe incorrect'
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Email ou mot de passe incorrect'
      });
    }

    // Récupérer client si existe
    const client = await Client.findOne({ userId: user._id });

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: 'Connexion réussie',
      token,
      user: {
        id: user._id,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        role: user.role,
        telephone: user.telephone,
        adresse: user.adresse,
        estActif: user.estActif,
        dateInscription: user.dateInscription,
        clientId: client?._id || null,
        typeClient: client?.typeClient || null
      }
    });

  } catch (error) {
    console.error('Erreur connexion:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
});


// =============================
// 🔍 VERIFY TOKEN
// =============================
router.get('/verify', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    res.json({
      success: true,
      message: 'Token valide',
      user: {
        id: user._id,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        role: user.role,
        telephone: user.telephone,
        adresse: user.adresse,
        estActif: user.estActif,
        dateInscription: user.dateInscription
      }
    });

  } catch (error) {
    console.error('Erreur verify:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
});

module.exports = router;