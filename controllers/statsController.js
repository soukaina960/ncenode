const User = require('../models/User');
const Facture = require('../models/Facture');
const Product = require('../models/Product');

// @desc    Obtenir toutes les statistiques pour le dashboard
// @route   GET /api/admin/statistiques
// @access  Private/Admin
exports.getAllStats = async (req, res) => {
  try {
    const now = new Date();
    const debutMois = new Date(now.getFullYear(), now.getMonth(), 1);
    const finMois = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const debutAnnee = new Date(now.getFullYear(), 0, 1);
    const finAnnee = new Date(now.getFullYear(), 11, 31, 23, 59, 59);

    // Exécuter toutes les requêtes en parallèle
    const [
      totalClients,
      totalAdmins,
      nouveauxClientsMois,
      clientsActifs,
      clientsInactifs,
      clientsParType,
      statsFactures,
      statsProduits,
      evolutionInscriptions,
      topClients
    ] = await Promise.all([
      // Total clients
      User.countDocuments({ role: 'client' }),
      
      // Total admins
      User.countDocuments({ role: { $in: ['admin', 'super_admin'] } }),
      
      // Nouveaux clients du mois
      User.countDocuments({
        role: 'client',
        dateInscription: { $gte: debutMois, $lte: finMois }
      }),
      
      // Clients actifs
      User.countDocuments({ role: 'client', estActif: true }),
      
      // Clients inactifs
      User.countDocuments({ role: 'client', estActif: false }),
      
      // Répartition par type de client
      User.aggregate([
        { $match: { role: 'client' } },
        { $group: { 
            _id: '$typeClient', 
            count: { $sum: 1 } 
          } 
        },
        { $sort: { _id: 1 } }
      ]),
      
      // Statistiques des factures
      Facture.aggregate([
        { $match: {} },
        { $group: {
            _id: null,
            totalFactures: { $sum: 1 },
            facturesMois: {
              $sum: {
                $cond: [
                  { $and: [
                    { $gte: ['$dateEmission', debutMois] },
                    { $lte: ['$dateEmission', finMois] }
                  ]},
                  1,
                  0
                ]
              }
            },
            chiffreAffaires: { $sum: '$montantTTC' },
            chiffreAffairesMois: {
              $sum: {
                $cond: [
                  { $and: [
                    { $gte: ['$dateEmission', debutMois] },
                    { $lte: ['$dateEmission', finMois] }
                  ]},
                  '$montantTTC',
                  0
                ]
              }
            },
            facturesPayees: {
              $sum: {
                $cond: [{ $eq: ['$statut', 'payée'] }, 1, 0]
              }
            },
            facturesEnAttente: {
              $sum: {
                $cond: [{ $eq: ['$statut', 'en_attente'] }, 1, 0]
              }
            },
            facturesEnRetard: {
              $sum: {
                $cond: [{ $eq: ['$statut', 'en_retard'] }, 1, 0]
              }
            }
          }
        }
      ]),
      
      // Statistiques des produits
      Product.aggregate([
        { $match: {} },
        { $group: {
            _id: null,
            totalProduits: { $sum: 1 },
            produitsEnStock: {
              $sum: {
                $cond: [
                  { $and: [
                    { $eq: ['$inStock', true] },
                    { $gt: ['$stockQuantity', 0] }
                  ]},
                  1,
                  0
                ]
              }
            },
            produitsNouveaux: {
              $sum: {
                $cond: [{ $eq: ['$isNew', true] }, 1, 0]
              }
            },
            produitsEnPromotion: {
              $sum: {
                $cond: [
                  { $and: [
                    { $exists: ['$discountPrice', true] },
                    { $gt: ['$discountPrice', 0] }
                  ]},
                  1,
                  0
                ]
              }
            },
            valeurStock: {
              $sum: { $multiply: ['$price', '$stockQuantity'] }
            }
          }
        }
      ]),
      
      // Évolution des inscriptions (par mois sur l'année)
      User.aggregate([
        { 
          $match: { 
            role: 'client',
            dateInscription: { $gte: debutAnnee, $lte: finAnnee }
          } 
        },
        {
          $group: {
            _id: { $month: '$dateInscription' },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      
      // Top clients par montant d'achats
      Facture.aggregate([
        { $match: { statut: 'payée' } },
        { $group: {
            _id: '$client',
            totalAchats: { $sum: '$montantTTC' },
            nombreFactures: { $sum: 1 }
          }
        },
        { $sort: { totalAchats: -1 } },
        { $limit: 5 },
        { 
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'clientInfo'
          }
        },
        { $unwind: '$clientInfo' },
        { $project: {
            _id: 1,
            totalAchats: 1,
            nombreFactures: 1,
            'clientInfo.nom': 1,
            'clientInfo.prenom': 1,
            'clientInfo.email': 1
          }
        }
      ])
    ]);

    // Formater les résultats
    const statsFacturesData = statsFactures[0] || {
      totalFactures: 0,
      facturesMois: 0,
      chiffreAffaires: 0,
      chiffreAffairesMois: 0,
      facturesPayees: 0,
      facturesEnAttente: 0,
      facturesEnRetard: 0
    };

    const statsProduitsData = statsProduits[0] || {
      totalProduits: 0,
      produitsEnStock: 0,
      produitsNouveaux: 0,
      produitsEnPromotion: 0,
      valeurStock: 0
    };

    // Formater l'évolution des inscriptions
    const evolutionInscriptionsFormatted = Array.from({ length: 12 }, (_, i) => {
      const monthData = evolutionInscriptions.find(item => item._id === i + 1);
      return {
        mois: i + 1,
        libelle: new Date(2024, i, 1).toLocaleString('fr-FR', { month: 'long' }),
        count: monthData ? monthData.count : 0
      };
    });

    res.json({
      success: true,
      statistiques: {
        // Statistiques clients
        totalClients,
        totalAdmins,
        nouveauxClientsMois,
        clientsActifs,
        clientsInactifs,
        clientsParType,
        
        // Statistiques factures
        totalFactures: statsFacturesData.totalFactures,
        facturesMois: statsFacturesData.facturesMois,
        chiffreAffaires: statsFacturesData.chiffreAffaires,
        chiffreAffairesMois: statsFacturesData.chiffreAffairesMois,
        facturesPayees: statsFacturesData.facturesPayees,
        facturesEnAttente: statsFacturesData.facturesEnAttente,
        facturesEnRetard: statsFacturesData.facturesEnRetard,
        
        // Statistiques produits
        totalProduits: statsProduitsData.totalProduits,
        produitsEnStock: statsProduitsData.produitsEnStock,
        produitsNouveaux: statsProduitsData.produitsNouveaux,
        produitsEnPromotion: statsProduitsData.produitsEnPromotion,
        valeurStock: statsProduitsData.valeurStock,
        
        // Données pour les graphiques
        evolutionInscriptions: evolutionInscriptionsFormatted,
        topClients
      }
    });

  } catch (error) {
    console.error('❌ Erreur getAllStats:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du chargement des statistiques',
      error: error.message
    });
  }
};

// @desc    Obtenir les statistiques des clients uniquement
// @route   GET /api/admin/stats/clients
// @access  Private/Admin
exports.getClientStats = async (req, res) => {
  try {
    const now = new Date();
    const debutMois = new Date(now.getFullYear(), now.getMonth(), 1);
    const finMois = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const [
      totalClients,
      totalAdmins,
      nouveauxClientsMois,
      clientsActifs,
      clientsInactifs,
      clientsParType,
      clientsParVille,
      evolutionJournaliere
    ] = await Promise.all([
      User.countDocuments({ role: 'client' }),
      User.countDocuments({ role: { $in: ['admin', 'super_admin'] } }),
      User.countDocuments({
        role: 'client',
        dateInscription: { $gte: debutMois, $lte: finMois }
      }),
      User.countDocuments({ role: 'client', estActif: true }),
      User.countDocuments({ role: 'client', estActif: false }),
      
      // Répartition par type
      User.aggregate([
        { $match: { role: 'client' } },
        { $group: { _id: '$typeClient', count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      
      // Répartition par ville
      User.aggregate([
        { $match: { role: 'client', 'adresse.ville': { $exists: true, $ne: '' } } },
        { $group: { _id: '$adresse.ville', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),
      
      // Évolution journalière (7 derniers jours)
      User.aggregate([
        { 
          $match: { 
            role: 'client',
            dateInscription: { 
              $gte: new Date(now.setDate(now.getDate() - 7)) 
            } 
          } 
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$dateInscription' } },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ])
    ]);

    res.json({
      success: true,
      statistiques: {
        totalClients,
        totalAdmins,
        nouveauxClientsMois,
        clientsActifs,
        clientsInactifs,
        clientsParType,
        clientsParVille,
        evolutionJournaliere
      }
    });

  } catch (error) {
    console.error('❌ Erreur getClientStats:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du chargement des statistiques clients',
      error: error.message
    });
  }
};

// @desc    Obtenir les statistiques des factures uniquement
// @route   GET /api/admin/stats/factures
// @access  Private/Admin
exports.getFactureStats = async (req, res) => {
  try {
    const now = new Date();
    const debutMois = new Date(now.getFullYear(), now.getMonth(), 1);
    const finMois = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const debutAnnee = new Date(now.getFullYear(), 0, 1);

    const stats = await Facture.aggregate([
      { $match: {} },
      {
        $facet: {
          global: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                montantTotal: { $sum: '$montantTTC' },
                moyenneParFacture: { $avg: '$montantTTC' },
                paye: {
                  $sum: { $cond: [{ $eq: ['$statut', 'payée'] }, 1, 0] }
                },
                enAttente: {
                  $sum: { $cond: [{ $eq: ['$statut', 'en_attente'] }, 1, 0] }
                },
                enRetard: {
                  $sum: { $cond: [{ $eq: ['$statut', 'en_retard'] }, 1, 0] }
                },
                annule: {
                  $sum: { $cond: [{ $eq: ['$statut', 'annulée'] }, 1, 0] }
                },
                montantPaye: {
                  $sum: {
                    $cond: [
                      { $eq: ['$statut', 'payée'] },
                      '$montantTTC',
                      0
                    ]
                  }
                }
              }
            }
          ],
          parMois: [
            {
              $match: {
                dateEmission: { $gte: debutAnnee }
              }
            },
            {
              $group: {
                _id: { $month: '$dateEmission' },
                count: { $sum: 1 },
                montant: { $sum: '$montantTTC' }
              }
            },
            { $sort: { _id: 1 } }
          ],
          parStatut: [
            {
              $group: {
                _id: '$statut',
                count: { $sum: 1 },
                montant: { $sum: '$montantTTC' }
              }
            }
          ],
          parModePaiement: [
            {
              $match: { modePaiement: { $exists: true, $ne: null } }
            },
            {
              $group: {
                _id: '$modePaiement',
                count: { $sum: 1 },
                montant: { $sum: '$montantTTC' }
              }
            }
          ],
          duMois: [
            {
              $match: {
                dateEmission: { $gte: debutMois, $lte: finMois }
              }
            },
            {
              $group: {
                _id: null,
                count: { $sum: 1 },
                montant: { $sum: '$montantTTC' }
              }
            }
          ]
        }
      }
    ]);

    const result = stats[0];
    
    res.json({
      success: true,
      statistiques: {
        global: result.global[0] || {
          total: 0,
          montantTotal: 0,
          moyenneParFacture: 0,
          paye: 0,
          enAttente: 0,
          enRetard: 0,
          annule: 0,
          montantPaye: 0
        },
        parMois: result.parMois,
        parStatut: result.parStatut,
        parModePaiement: result.parModePaiement,
        duMois: result.duMois[0] || { count: 0, montant: 0 }
      }
    });

  } catch (error) {
    console.error('❌ Erreur getFactureStats:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du chargement des statistiques factures',
      error: error.message
    });
  }
};

// @desc    Obtenir les statistiques des produits uniquement
// @route   GET /api/admin/stats/produits
// @access  Private/Admin
exports.getProductStats = async (req, res) => {
  try {
    const stats = await Product.aggregate([
      { $match: {} },
      {
        $facet: {
          global: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                enStock: {
                  $sum: {
                    $cond: [
                      { $and: [
                        { $eq: ['$inStock', true] },
                        { $gt: ['$stockQuantity', 0] }
                      ]},
                      1,
                      0
                    ]
                  }
                },
                rupture: {
                  $sum: {
                    $cond: [
                      { $or: [
                        { $eq: ['$inStock', false] },
                        { $eq: ['$stockQuantity', 0] }
                      ]},
                      1,
                      0
                    ]
                  }
                },
                valeurStock: {
                  $sum: { $multiply: ['$price', '$stockQuantity'] }
                },
                prixMoyen: { $avg: '$price' },
                nouveaux: {
                  $sum: { $cond: [{ $eq: ['$isNew', true] }, 1, 0] }
                },
                featured: {
                  $sum: { $cond: [{ $eq: ['$isFeatured', true] }, 1, 0] }
                }
              }
            }
          ],
          parCategorie: [
            {
              $group: {
                _id: '$category',
                count: { $sum: 1 },
                valeur: { $sum: { $multiply: ['$price', '$stockQuantity'] } }
              }
            },
            { $sort: { count: -1 } }
          ],
          parMarque: [
            {
              $group: {
                _id: '$brand',
                count: { $sum: 1 }
              }
            },
            { $sort: { count: -1 } },
            { $limit: 10 }
          ],
          produitsPlusStock: [
            {
              $match: { stockQuantity: { $gt: 0 } }
            },
            {
              $sort: { stockQuantity: -1 }
            },
            { $limit: 5 },
            {
              $project: {
                _id: 1,
                code: 1,
                name: 1,
                stockQuantity: 1,
                price: 1
              }
            }
          ],
          produitsMoinsStock: [
            {
              $match: { stockQuantity: { $gt: 0 } }
            },
            {
              $sort: { stockQuantity: 1 }
            },
            { $limit: 5 },
            {
              $project: {
                _id: 1,
                code: 1,
                name: 1,
                stockQuantity: 1,
                price: 1
              }
            }
          ]
        }
      }
    ]);

    const result = stats[0];
    
    res.json({
      success: true,
      statistiques: {
        global: result.global[0] || {
          total: 0,
          enStock: 0,
          rupture: 0,
          valeurStock: 0,
          prixMoyen: 0,
          nouveaux: 0,
          featured: 0
        },
        parCategorie: result.parCategorie,
        parMarque: result.parMarque,
        produitsPlusStock: result.produitsPlusStock,
        produitsMoinsStock: result.produitsMoinsStock
      }
    });

  } catch (error) {
    console.error('❌ Erreur getProductStats:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du chargement des statistiques produits',
      error: error.message
    });
  }
};

// @desc    Debug - Obtenir des statistiques simplifiées pour tester
// @route   GET /api/admin/debug-stats
// @access  Private/Admin
exports.debugStats = async (req, res) => {
  try {
    const totalClients = await User.countDocuments({ role: 'client' });
    const totalAdmins = await User.countDocuments({ role: { $in: ['admin', 'super_admin'] } });
    const totalFactures = await Facture.countDocuments();
    const totalProduits = await Product.countDocuments();

    res.json({
      success: true,
      stats: {
        totalClients,
        totalAdmins,
        totalFactures,
        totalProduits,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('❌ Erreur debugStats:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur de débogage',
      error: error.message
    });
  }
};