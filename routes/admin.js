// routes/admin.js - Version corrigée
const express = require('express');
const User = require('../models/User');
const { adminAuth } = require('../middleware/auth');

const router = express.Router();

// Route pour récupérer uniquement les clients - CORRIGÉE
router.get('/clients', adminAuth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    console.log('🔄 Chargement des CLIENTS uniquement');

    // Récupérer UNIQUEMENT les utilisateurs avec role: 'client'
    const users = await User.find({ role: 'client' })
      .select('nom prenom email telephone estActif dateInscription typeClient notesAdmin adresse')
      .sort({ dateInscription: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments({ role: 'client' });

    console.log(`📊 Résultat query: ${users.length} clients trouvés sur ${total} total`);

    // Formater les clients
    const clients = users.map(user => {
      console.log('👤 Client formaté:', {
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        role: user.role
      });

      return {
        _id: user._id.toString(),
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        telephone: user.telephone,
        estActif: user.estActif,
        dateInscription: user.dateInscription,
        typeClient: user.typeClient,
        notesAdmin: user.notesAdmin || [],
        adresse: user.adresse || {}
      };
    });

    res.json({
      success: true,
      clients,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('❌ Erreur chargement clients:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des clients'
    });
  }
});

// Route de debug pour voir tous les utilisateurs
router.get('/debug-users', adminAuth, async (req, res) => {
  try {
    const allUsers = await User.find({});
    
    console.log('🔍 DEBUG - Tous les utilisateurs:');
    allUsers.forEach((user, index) => {
      console.log(`Utilisateur ${index + 1}:`, {
        _id: user._id,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        role: user.role,
        estActif: user.estActif
      });
    });

    const clients = allUsers.filter(user => user.role === 'client');
    const admins = allUsers.filter(user => user.role === 'admin');

    res.json({
      success: true,
      totalUsers: allUsers.length,
      clients: clients.length,
      admins: admins.length,
      allUsers: allUsers.map(user => ({
        _id: user._id,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        role: user.role,
        estActif: user.estActif
      }))
    });
  } catch (error) {
    console.error('❌ Erreur debug:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur debug'
    });
  }
});

// Statistiques corrigées
router.get('/statistiques', adminAuth, async (req, res) => {
  try {
    console.log('📊 Chargement des statistiques');

    const totalClients = await User.countDocuments({ role: 'client' });
    const totalAdmins = await User.countDocuments({ role: 'admin' });
    
    // Nouveaux clients ce mois
    const debutMois = new Date();
    debutMois.setDate(1);
    debutMois.setHours(0, 0, 0, 0);
    
    const nouveauxClientsMois = await User.countDocuments({
      role: 'client',
      dateInscription: { $gte: debutMois }
    });

    // Clients actifs/inactifs
    const clientsActifs = await User.countDocuments({ 
      role: 'client', 
      estActif: true 
    });

    const clientsInactifs = await User.countDocuments({ 
      role: 'client', 
      estActif: false 
    });

    // Répartition par type de client
    const clientsParType = await User.aggregate([
      { $match: { role: 'client' } },
      {
        $group: {
          _id: '$typeClient',
          count: { $sum: 1 }
        }
      }
    ]);

    const stats = {
      totalClients,
      totalAdmins,
      nouveauxClientsMois,
      clientsActifs,
      clientsInactifs,
      clientsParType: clientsParType.map(item => ({
        _id: item._id || 'particulier',
        count: item.count
      }))
    };

    console.log('✅ Statistiques réelles:', stats);

    res.json({
      success: true,
      statistiques: stats
    });
  } catch (error) {
    console.error('❌ Erreur chargement statistiques:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du chargement des statistiques'
    });
  }
});

// Les autres routes restent les mêmes...
router.get('/clients/:id', adminAuth, async (req, res) => {
  try {
    const clientId = req.params.id;
    console.log('🔍 Détail client demandé:', clientId);

    const user = await User.findOne({ 
      _id: clientId, 
      role: 'client' 
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Client non trouvé'
      });
    }

    const client = {
      _id: user._id.toString(),
      nom: user.nom,
      prenom: user.prenom,
      email: user.email,
      telephone: user.telephone,
      estActif: user.estActif,
      dateInscription: user.dateInscription,
      typeClient: user.typeClient,
      notesAdmin: user.notesAdmin || [],
      adresse: user.adresse || {}
    };

    res.json({
      success: true,
      client
    });
  } catch (error) {
    console.error('❌ Erreur détail client:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du client'
    });
  }
});

module.exports = router;