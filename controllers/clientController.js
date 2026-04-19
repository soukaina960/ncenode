// controllers/clientController.js
const User = require('../models/User');
const bcrypt = require('bcryptjs');

// @desc    Obtenir tous les clients avec pagination
// @route   GET /api/admin/clients
// @access  Private/Admin
const getClients = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    const filter = { role: 'client' };
    
    if (req.query.estActif !== undefined) {
      filter.estActif = req.query.estActif === 'true';
    }
    
    if (req.query.typeClient) {
      filter.typeClient = req.query.typeClient;
    }
    
    if (req.query.search) {
      filter.$or = [
        { nom: { $regex: req.query.search, $options: 'i' } },
        { prenom: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { telephone: { $regex: req.query.search, $options: 'i' } },
        { codeClient: { $regex: req.query.search, $options: 'i' } }
      ];
    }
    
    let select = '-password';
    if (req.query.fields) {
      select = req.query.fields.split(',').join(' ') + ' -password';
    }

    const clients = await User.find(filter)
      .select(select)
      .sort({ dateInscription: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments(filter);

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
    console.error('❌ Erreur getClients:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du chargement des clients',
      error: error.message
    });
  }
};

// @desc    Rechercher des clients
// @route   GET /api/admin/clients/search
// @access  Private/Admin
const searchClients = async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Terme de recherche requis'
      });
    }

    const clients = await User.find({
      role: 'client',
      $or: [
        { nom: { $regex: q, $options: 'i' } },
        { prenom: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { telephone: { $regex: q, $options: 'i' } },
        { codeClient: { $regex: q, $options: 'i' } }
      ]
    })
    .select('-password')
    .limit(20);

    res.json({
      success: true,
      clients,
      total: clients.length
    });
  } catch (error) {
    console.error('❌ Erreur searchClients:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche',
      error: error.message
    });
  }
};

// @desc    Obtenir un client par ID
// @route   GET /api/admin/clients/:id
// @access  Private/Admin
const getClientById = async (req, res) => {
  try {
    const client = await User.findById(req.params.id)
      .select('-password')
      .populate({
        path: 'notesAdmin.auteur',
        select: 'nom prenom email'
      });

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Client non trouvé'
      });
    }

    if (client.role !== 'client') {
      return res.status(403).json({
        success: false,
        message: 'L\'utilisateur n\'est pas un client'
      });
    }

    res.json({
      success: true,
      client
    });
  } catch (error) {
    console.error('❌ Erreur getClientById:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du chargement du client',
      error: error.message
    });
  }
};

// @desc    Créer un nouveau client
// @route   POST /api/admin/clients
// @access  Private/Admin
const createClient = async (req, res) => {
  try {
    const { email, telephone, nom, prenom } = req.body;

    if (!nom || !prenom || !email || !telephone) {
      return res.status(400).json({
        success: false,
        message: 'Les champs nom, prénom, email et téléphone sont obligatoires'
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Un utilisateur avec cet email existe déjà'
      });
    }

    const existingPhone = await User.findOne({ telephone });
    if (existingPhone) {
      return res.status(400).json({
        success: false,
        message: 'Un utilisateur avec ce téléphone existe déjà'
      });
    }

    const tempPassword = Math.random().toString(36).slice(-8) + 
                        Math.random().toString(36).slice(-8).toUpperCase();
    const hashedPassword = await bcrypt.hash(tempPassword, 10);

    const client = new User({
      ...req.body,
      password: hashedPassword,
      role: 'client',
      dateInscription: new Date()
    });

    await client.save();

    const clientResponse = client.toObject();
    delete clientResponse.password;

    res.status(201).json({
      success: true,
      message: 'Client créé avec succès',
      client: clientResponse,
      tempPassword: process.env.NODE_ENV === 'development' ? tempPassword : undefined
    });
  } catch (error) {
    console.error('❌ Erreur createClient:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du client',
      error: error.message
    });
  }
};

// @desc    Mettre à jour un client
// @route   PUT /api/admin/clients/:id
// @access  Private/Admin
const updateClient = async (req, res) => {
  try {
    const { email, telephone } = req.body;
    const clientId = req.params.id;

    const existingClient = await User.findById(clientId);
    if (!existingClient) {
      return res.status(404).json({
        success: false,
        message: 'Client non trouvé'
      });
    }

    if (existingClient.role !== 'client') {
      return res.status(403).json({
        success: false,
        message: 'L\'utilisateur n\'est pas un client'
      });
    }

    if (email && email !== existingClient.email) {
      const emailExists = await User.findOne({ 
        email, 
        _id: { $ne: clientId } 
      });
      if (emailExists) {
        return res.status(400).json({
          success: false,
          message: 'Cet email est déjà utilisé par un autre client'
        });
      }
    }

    if (telephone && telephone !== existingClient.telephone) {
      const phoneExists = await User.findOne({ 
        telephone, 
        _id: { $ne: clientId } 
      });
      if (phoneExists) {
        return res.status(400).json({
          success: false,
          message: 'Ce téléphone est déjà utilisé par un autre client'
        });
      }
    }

    const client = await User.findByIdAndUpdate(
      clientId,
      { $set: req.body },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      success: true,
      message: 'Client mis à jour avec succès',
      client
    });
  } catch (error) {
    console.error('❌ Erreur updateClient:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du client',
      error: error.message
    });
  }
};

// @desc    Supprimer un client
// @route   DELETE /api/admin/clients/:id
// @access  Private/Admin
const deleteClient = async (req, res) => {
  try {
    const client = await User.findById(req.params.id);

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Client non trouvé'
      });
    }

    if (client.role !== 'client') {
      return res.status(403).json({
        success: false,
        message: 'L\'utilisateur n\'est pas un client'
      });
    }

    if (req.user._id.toString() === req.params.id) {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas supprimer votre propre compte'
      });
    }

    await User.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Client supprimé avec succès'
    });
  } catch (error) {
    console.error('❌ Erreur deleteClient:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du client',
      error: error.message
    });
  }
};

// @desc    Changer le statut d'un client
// @route   PATCH /api/admin/clients/:id/statut
// @access  Private/Admin
const toggleClientStatus = async (req, res) => {
  try {
    const { estActif } = req.body;

    if (estActif === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Le champ estActif est requis'
      });
    }

    const client = await User.findById(req.params.id);

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Client non trouvé'
      });
    }

    if (client.role !== 'client') {
      return res.status(403).json({
        success: false,
        message: 'L\'utilisateur n\'est pas un client'
      });
    }

    if (req.user._id.toString() === req.params.id && !estActif) {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas désactiver votre propre compte'
      });
    }

    client.estActif = estActif;
    await client.save();

    const clientResponse = client.toObject();
    delete clientResponse.password;

    res.json({
      success: true,
      message: `Client ${estActif ? 'activé' : 'désactivé'} avec succès`,
      client: clientResponse
    });
  } catch (error) {
    console.error('❌ Erreur toggleClientStatus:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du changement de statut',
      error: error.message
    });
  }
};

// @desc    Ajouter une note à un client
// @route   POST /api/admin/clients/:id/notes
// @access  Private/Admin
const addNoteToClient = async (req, res) => {
  try {
    const { contenu } = req.body;

    if (!contenu || !contenu.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Le contenu de la note est requis'
      });
    }

    const client = await User.findById(req.params.id);

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Client non trouvé'
      });
    }

    if (client.role !== 'client') {
      return res.status(403).json({
        success: false,
        message: 'L\'utilisateur n\'est pas un client'
      });
    }

    client.notesAdmin = client.notesAdmin || [];
    client.notesAdmin.push({
      auteur: req.user._id,
      contenu: contenu.trim(),
      date: new Date()
    });

    await client.save();

    await client.populate({
      path: 'notesAdmin.auteur',
      select: 'nom prenom email'
    });

    const clientResponse = client.toObject();
    delete clientResponse.password;

    res.json({
      success: true,
      message: 'Note ajoutée avec succès',
      client: clientResponse
    });
  } catch (error) {
    console.error('❌ Erreur addNoteToClient:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout de la note',
      error: error.message
    });
  }
};

// @desc    Obtenir les statistiques des clients
// @route   GET /api/admin/statistiques
// @access  Private/Admin
const getClientStats = async (req, res) => {
  try {
    const now = new Date();
    const debutMois = new Date(now.getFullYear(), now.getMonth(), 1);
    const finMois = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const totalClients = await User.countDocuments({ role: 'client' });
    
    const totalAdmins = await User.countDocuments({ 
      role: { $in: ['admin', 'super_admin'] } 
    });
    
    const nouveauxClientsMois = await User.countDocuments({
      role: 'client',
      dateInscription: { $gte: debutMois, $lte: finMois }
    });
    
    const clientsActifs = await User.countDocuments({ 
      role: 'client', 
      estActif: true 
    });
    
    const clientsInactifs = await User.countDocuments({ 
      role: 'client', 
      estActif: false 
    });
    
    const clientsParType = await User.aggregate([
      { $match: { role: 'client' } },
      { $group: { _id: '$typeClient', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      success: true,
      statistiques: {
        totalClients,
        totalAdmins,
        nouveauxClientsMois,
        clientsActifs,
        clientsInactifs,
        clientsParType
      }
    });
  } catch (error) {
    console.error('❌ Erreur getClientStats:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du chargement des statistiques',
      error: error.message
    });
  }
};

// @desc    Debug - Obtenir tous les utilisateurs
// @route   GET /api/admin/debug-users
// @access  Private/Admin
const debugUsers = async (req, res) => {
  try {
    const users = await User.find({})
      .select('-password')
      .sort({ role: 1, dateInscription: -1 });
    
    const stats = {
      total: users.length,
      clients: users.filter(u => u.role === 'client').length,
      admins: users.filter(u => ['admin', 'super_admin'].includes(u.role)).length,
      actifs: users.filter(u => u.estActif).length,
      inactifs: users.filter(u => !u.estActif).length
    };

    res.json({
      success: true,
      stats,
      users
    });
  } catch (error) {
    console.error('❌ Erreur debugUsers:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur de débogage',
      error: error.message
    });
  }
};

// EXPORTER TOUTES LES FONCTIONS
module.exports = {
  getClients,
  searchClients,
  getClientById,
  createClient,
  updateClient,
  deleteClient,
  toggleClientStatus,
  addNoteToClient,
  getClientStats,
  debugUsers
};