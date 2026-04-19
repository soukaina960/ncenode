const express = require('express');
const router = express.Router();
const Facture = require('../models/Facture');
const User = require('../models/User');
const Client = require('../models/Client');
const Counter = require('../models/Counter');
const PDFDocument = require('pdfkit');
const nodemailer = require('nodemailer');

console.log('🔥 Route /api/factures initialisée');

// ==============================================
// MIDDLEWARE DE VÉRIFICATION DU CLIENT (User) - VERSION CORRIGÉE
// ==============================================
const verifierUser = async (req, res, next) => {
  // ✅ LISTE DES ROUTES À IGNORER
  const routesIgnorees = ['/send-email', '/pdf', '/pdf-generate'];
  const cheminIgnore = routesIgnorees.some(route => req.path.includes(route));
  
  if (cheminIgnore) {
    console.log(`⏩ Middleware ignoré pour ${req.method} ${req.path}`);
    return next();
  }
  
  if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
    const userId = req.body.client || req.params.clientId;
    
    if (!userId) {
      return res.status(400).json({ 
        success: false, 
        message: 'L\'ID de l\'utilisateur est requis' 
      });
    }
    
    try {
      // Vérifier que l'utilisateur existe
      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ 
          success: false, 
          message: 'L\'utilisateur spécifié n\'existe pas' 
        });
      }
      
      // Vérifier que cet utilisateur a bien un profil client
      const client = await Client.findOne({ userId: user._id });
      if (!client) {
        return res.status(404).json({ 
          success: false, 
          message: 'Cet utilisateur n\'a pas de profil client' 
        });
      }
      
      req.userVerifie = user;
      req.clientVerifie = client;
      next();
    } catch (error) {
      return res.status(400).json({ 
        success: false, 
        message: 'ID utilisateur invalide' 
      });
    }
  } else {
    next();
  }
};

// Middleware pour les routes avec ID
router.use('/:id', (req, res, next) => {
  if (['PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    return verifierUser(req, res, next);
  }
  next();
});

// Middleware pour les routes sans ID
router.use('/', (req, res, next) => {
  if (req.method === 'POST') {
    return verifierUser(req, res, next);
  }
  next();
});

// ==============================================
// GET /factures - Liste des factures avec double populate
// ==============================================
router.get('/', async (req, res) => {
  console.log('📥 Requête GET /api/factures reçue');
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const query = {};

    // Filtres
    if (req.query.statut) query.statut = req.query.statut;
    if (req.query.client) query.client = req.query.client;
    
    if (req.query.dateDebut || req.query.dateFin) {
      query.dateEmission = {};
      if (req.query.dateDebut) query.dateEmission.$gte = new Date(req.query.dateDebut);
      if (req.query.dateFin) query.dateEmission.$lte = new Date(req.query.dateFin);
    }

    // Recherche textuelle
    if (req.query.search) {
      const users = await User.find({
        $or: [
          { nom: { $regex: req.query.search, $options: 'i' } },
          { prenom: { $regex: req.query.search, $options: 'i' } },
          { email: { $regex: req.query.search, $options: 'i' } }
        ]
      }).select('_id');
      
      query.$or = [
        { numeroFacture: { $regex: req.query.search, $options: 'i' } },
        { client: { $in: users.map(u => u._id) } }
      ];
    }

    const total = await Facture.countDocuments(query);
    
    // DOUBLE POPULATE: D'abord User, puis on va chercher Client associé
    const factures = await Facture.find(query)
      .populate({
        path: 'client',
        model: 'User',
        select: 'nom prenom email telephone adresse'
      })
      .sort({ dateEmission: -1 })
      .skip(skip)
      .limit(limit);

    // Enrichir avec les données Client pour chaque facture
    const facturesEnrichies = await Promise.all(factures.map(async (facture) => {
      const factureObj = facture.toObject();
      
      if (facture.client && facture.client._id) {
        // Chercher le profil client associé à cet utilisateur
        const client = await Client.findOne({ userId: facture.client._id })
          .select('typeClient preferences projets');
        
        if (client) {
          factureObj.clientDetails = client;
        }
      }
      
      return factureObj;
    }));

    res.json({
      success: true,
      data: facturesEnrichies,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('❌ Erreur chargement factures:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==============================================
// GET /factures/stats - Statistiques des factures
// ==============================================
router.get('/stats', async (req, res) => {
  try {
    const total = await Facture.countDocuments();
    const paye = await Facture.countDocuments({ statut: 'payée' });
    const enAttente = await Facture.countDocuments({ statut: 'en_attente' });
    const enRetard = await Facture.countDocuments({ statut: 'en_retard' });

    const montantAggregation = await Facture.aggregate([
      { $group: { _id: null, total: { $sum: '$montantTTC' } } }
    ]);
    const montantTotal = montantAggregation[0]?.total || 0;

    const montantPayeAggregation = await Facture.aggregate([
      { $match: { statut: 'payée' } },
      { $group: { _id: null, total: { $sum: '$montantTTC' } } }
    ]);
    const montantPaye = montantPayeAggregation[0]?.total || 0;

    res.json({
      success: true,
      data: {
        total,
        paye,
        enAttente,
        enRetard,
        montantTotal,
        montantPaye
      }
    });
  } catch (error) {
    console.error('❌ Erreur stats factures:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==============================================
// GET /factures/clients/:userId - Factures d'un utilisateur spécifique
// ==============================================
router.get('/clients/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Vérifier que l'utilisateur existe
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'Utilisateur non trouvé' 
      });
    }

    // Chercher le profil client associé
    const client = await Client.findOne({ userId: user._id });

    const query = { client: userId };
    if (req.query.statut) query.statut = req.query.statut;

    const total = await Facture.countDocuments(query);
    const factures = await Facture.find(query)
      .populate('client', 'nom prenom email')
      .sort({ dateEmission: -1 })
      .skip(skip)
      .limit(limit);

    // Calculer les totaux
    const montantTotal = await Facture.aggregate([
      { $match: { client: userId } },
      { $group: { _id: null, total: { $sum: '$montantTTC' } } }
    ]);

    res.json({
      success: true,
      data: {
        user: {
          _id: user._id,
          nom: user.nom,
          prenom: user.prenom,
          email: user.email,
          telephone: user.telephone
        },
        client: client ? {
          _id: client._id,
          typeClient: client.typeClient
        } : null,
        factures,
        stats: {
          total: factures.length,
          montantTotal: montantTotal[0]?.total || 0
        }
      },
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('❌ Erreur chargement factures client:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==============================================
// GET /factures/:id - Détail d'une facture
// ==============================================
router.get('/:id', async (req, res) => {
  try {
    const facture = await Facture.findById(req.params.id)
      .populate('client', 'nom prenom email telephone adresse')
      .populate('articles.produit');

    if (!facture) {
      return res.status(404).json({ 
        success: false, 
        message: 'Facture non trouvée' 
      });
    }

    // Enrichir avec les données Client
    const factureObj = facture.toObject();
    if (facture.client && facture.client._id) {
      const client = await Client.findOne({ userId: facture.client._id });
      if (client) {
        factureObj.clientDetails = client;
      }
    }

    res.json({ success: true, data: factureObj });
  } catch (error) {
    console.error('❌ Erreur détail facture:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==============================================
// POST /factures - Créer une facture
// ==============================================
router.post('/', async (req, res) => {
  try {
    console.log('📦 Données reçues pour création:', req.body);
    
    if (!req.body.client) {
      return res.status(400).json({ 
        success: false, 
        message: 'L\'ID de l\'utilisateur est requis pour créer une facture' 
      });
    }

    // Vérifier que l'utilisateur existe
    const user = await User.findById(req.body.client);
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: `L'utilisateur avec l'ID ${req.body.client} n'existe pas` 
      });
    }

    // Vérifier le profil client
    const client = await Client.findOne({ userId: user._id });
    if (!client) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cet utilisateur n\'a pas de profil client' 
      });
    }

    console.log('✅ Utilisateur trouvé:', user.nom, user.prenom);

    const factureData = { ...req.body };
    delete factureData._id;
    
    // Génération du numéro de facture
    const counter = await Counter.findOneAndUpdate(
      { name: 'facture' },
      { $inc: { value: 1 } },
      { new: true, upsert: true }
    );
    
    const year = new Date().getFullYear();
    const month = (new Date().getMonth() + 1).toString().padStart(2, '0');
    const sequence = counter.value.toString().padStart(6, '0');
    
    factureData.numeroFacture = `FACT-${year}-${month}-${sequence}`;

    const facture = new Facture(factureData);

    // Calculer les totaux
    if (facture.articles && facture.articles.length > 0) {
      let totalHT = 0;
      let totalTVA = 0;

      facture.articles.forEach(article => {
        const montantHT = article.prixUnitaireHT * article.quantite;
        totalHT += montantHT;
        totalTVA += montantHT * ((article.tva || 20) / 100);
      });

      facture.montantHT = totalHT;
      facture.montantTVA = totalTVA;
      facture.montantTTC = totalHT + totalTVA;
    }

    await facture.save();
    
    // Peupler les données
    await facture.populate('client', 'nom prenom email telephone');

    // Vérifier et initialiser le tableau
    if (!client.historiqueCommandes) {
      client.historiqueCommandes = [];
    }
    
    // Ajouter cette facture à l'historique du client
    client.historiqueCommandes.push(facture._id);
    await client.save();

    console.log('✅ Facture créée avec succès:', facture.numeroFacture);

    res.status(201).json({
      success: true,
      message: 'Facture créée avec succès',
      data: facture
    });

  } catch (error) {
    console.error('❌ Erreur création facture:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      details: error.errors
    });
  }
});

// ==============================================
// PUT /factures/:id - Modifier une facture
// ==============================================
router.put('/:id', async (req, res) => {
  try {
    console.log('📦 Données reçues pour modification:', req.body);
    
    const facture = await Facture.findById(req.params.id);
    
    if (!facture) {
      return res.status(404).json({ 
        success: false, 
        message: 'Facture non trouvée' 
      });
    }

    if (facture.statut === 'payée') {
      return res.status(400).json({ 
        success: false, 
        message: 'Impossible de modifier une facture payée' 
      });
    }

    // Si le client est modifié, vérifier
    if (req.body.client && req.body.client !== facture.client.toString()) {
      const user = await User.findById(req.body.client);
      if (!user) {
        return res.status(404).json({ 
          success: false, 
          message: 'Le nouvel utilisateur spécifié n\'existe pas' 
        });
      }
      
      const client = await Client.findOne({ userId: user._id });
      if (!client) {
        return res.status(400).json({ 
          success: false, 
          message: 'Le nouvel utilisateur n\'a pas de profil client' 
        });
      }
    }

    Object.assign(facture, req.body);
    
    if (req.body.articles) {
      let totalHT = 0;
      let totalTVA = 0;

      facture.articles.forEach(article => {
        const montantHT = article.prixUnitaireHT * article.quantite;
        totalHT += montantHT;
        totalTVA += montantHT * ((article.tva || 20) / 100);
      });

      facture.montantHT = totalHT;
      facture.montantTVA = totalTVA;
      facture.montantTTC = totalHT + totalTVA;
    }

    await facture.save();
    await facture.populate('client', 'nom prenom email');

    res.json({
      success: true,
      message: 'Facture mise à jour avec succès',
      data: facture
    });

  } catch (error) {
    console.error('❌ Erreur modification facture:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==============================================
// DELETE /factures/:id - Supprimer une facture
// ==============================================
router.delete('/:id', async (req, res) => {
  try {
    const facture = await Facture.findById(req.params.id);
    
    if (!facture) {
      return res.status(404).json({ 
        success: false, 
        message: 'Facture non trouvée' 
      });
    }

    if (facture.statut === 'payée') {
      return res.status(400).json({ 
        success: false, 
        message: 'Impossible de supprimer une facture payée' 
      });
    }

    // Retirer la facture de l'historique du client
    const client = await Client.findOne({ userId: facture.client });
    if (client) {
      client.historiqueCommandes = client.historiqueCommandes.filter(
        id => id.toString() !== facture._id.toString()
      );
      await client.save();
    }

    await facture.deleteOne();

    res.json({
      success: true,
      message: 'Facture supprimée avec succès'
    });

  } catch (error) {
    console.error('❌ Erreur suppression facture:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==============================================
// PATCH /factures/:id/payer - Marquer comme payée
// ==============================================
router.patch('/:id/payer', async (req, res) => {
  try {
    const { modePaiement, datePaiement } = req.body;
    const facture = await Facture.findById(req.params.id);
    
    if (!facture) {
      return res.status(404).json({ 
        success: false, 
        message: 'Facture non trouvée' 
      });
    }

    if (facture.statut === 'payée') {
      return res.status(400).json({ 
        success: false, 
        message: 'Facture déjà payée' 
      });
    }

    if (!facture.client) {
      return res.status(400).json({ 
        success: false, 
        message: 'Impossible de payer une facture sans client associé' 
      });
    }

    facture.statut = 'payée';
    facture.modePaiement = modePaiement;
    facture.datePaiement = datePaiement || new Date();
    
    await facture.save();
    await facture.populate('client', 'nom prenom email');

    res.json({
      success: true,
      message: 'Facture marquée comme payée',
      data: facture
    });

  } catch (error) {
    console.error('❌ Erreur paiement facture:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==============================================
// GET /factures/:id/pdf - Rediriger vers pdf-generate
// ==============================================
router.get('/:id/pdf', async (req, res) => {
  try {
    console.log(`📄 Demande PDF pour facture ${req.params.id} - Redirection`);
    
    const facture = await Facture.findById(req.params.id);
    
    if (!facture) {
      return res.status(404).json({ success: false, message: 'Facture non trouvée' });
    }
    
    // Rediriger vers la route de génération PDF
    res.redirect(`/api/factures/${req.params.id}/pdf-generate`);
  } catch (error) {
    console.error('❌ Erreur redirection PDF:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==============================================
// GET /factures/:id/pdf-generate - Générer et télécharger le PDF
// ==============================================
router.get('/:id/pdf-generate', async (req, res) => {
  try {
    console.log(`📄 Génération PDF pour facture ${req.params.id}`);
    
    const facture = await Facture.findById(req.params.id)
      .populate('client')
      .populate('articles.produit');

    if (!facture) {
      return res.status(404).json({ success: false, message: 'Facture non trouvée' });
    }

    // Configuration de la réponse
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=facture-${facture.numeroFacture}.pdf`);

    // Création du document PDF
    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);

    // ==============================================
    // EN-TÊTE DU PDF
    // ==============================================
    doc.fontSize(20).font('Helvetica-Bold').text('FACTURE', 50, 50);
    doc.fontSize(10).font('Helvetica').text(`N° ${facture.numeroFacture}`, 50, 75);
    
    doc.text(`Date d'émission: ${new Date(facture.dateEmission).toLocaleDateString('fr-FR')}`, 400, 50);
    doc.text(`Date d'échéance: ${new Date(facture.dateEcheance).toLocaleDateString('fr-FR')}`, 400, 65);
    
    doc.moveTo(50, 95).lineTo(550, 95).stroke();

    // ==============================================
    // INFORMATIONS CLIENT
    // ==============================================
    let yPosition = 120;
    
    doc.fontSize(12).font('Helvetica-Bold').text('Facturé à :', 50, yPosition);
    yPosition += 20;
    
    doc.fontSize(10).font('Helvetica');
    
    if (facture.client) {
      doc.text(`${facture.client.prenom || ''} ${facture.client.nom || ''}`, 50, yPosition);
      yPosition += 15;
      
      if (facture.client.email) {
        doc.text(`Email: ${facture.client.email}`, 50, yPosition);
        yPosition += 15;
      }
      
      if (facture.client.telephone) {
        doc.text(`Tél: ${facture.client.telephone}`, 50, yPosition);
        yPosition += 15;
      }
      
      if (facture.client.adresse) {
        const adresse = facture.client.adresse;
        if (adresse.rue) doc.text(adresse.rue, 50, yPosition);
        yPosition += 15;
        if (adresse.codePostal || adresse.ville) {
          doc.text(`${adresse.codePostal || ''} ${adresse.ville || ''}`, 50, yPosition);
          yPosition += 15;
        }
        if (adresse.pays) {
          doc.text(adresse.pays, 50, yPosition);
          yPosition += 15;
        }
      }
    }

    // ==============================================
    // TABLEAU DES ARTICLES
    // ==============================================
    yPosition += 20;
    
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Désignation', 50, yPosition);
    doc.text('Qté', 300, yPosition);
    doc.text('Prix HT', 350, yPosition);
    doc.text('TVA', 420, yPosition);
    doc.text('Total HT', 480, yPosition);
    
    yPosition += 15;
    doc.moveTo(50, yPosition).lineTo(550, yPosition).stroke();
    yPosition += 10;
    
    doc.fontSize(9).font('Helvetica');
    
    if (facture.articles && facture.articles.length > 0) {
      facture.articles.forEach(article => {
        if (yPosition > 700) {
          doc.addPage();
          yPosition = 50;
        }
        
        const designation = article.designation || 'Produit';
        const shortDesignation = designation.length > 30 ? designation.substring(0, 30) + '...' : designation;
        
        doc.text(shortDesignation, 50, yPosition);
        doc.text(article.quantite.toString(), 300, yPosition);
        doc.text(`${article.prixUnitaireHT.toFixed(2)}DH`, 350, yPosition);
        doc.text(`${article.tva || 20}%`, 420, yPosition);
        doc.text(`${article.montantHT.toFixed(2)}DH`, 480, yPosition);
        
        yPosition += 20;
      });
    }
    
    // ==============================================
    // TOTAUX
    // ==============================================
    yPosition += 10;
    doc.moveTo(50, yPosition).lineTo(550, yPosition).stroke();
    yPosition += 10;
    
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Total HT:', 400, yPosition);
    doc.fontSize(10).font('Helvetica');
    doc.text(`${facture.montantHT.toFixed(2)}DH`, 480, yPosition);
    yPosition += 15;
    
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('TVA (20%):', 400, yPosition);
    doc.fontSize(10).font('Helvetica');
    doc.text(`${facture.montantTVA.toFixed(2)}DH`, 480, yPosition);
    yPosition += 15;
    
    doc.fontSize(12).font('Helvetica-Bold');
    doc.text('TOTAL TTC:', 400, yPosition);
    doc.fontSize(12).font('Helvetica');
    doc.text(`${facture.montantTTC.toFixed(2)}DH`, 480, yPosition);
    yPosition += 25;
    
    // ==============================================
    // CONDITIONS DE PAIEMENT
    // ==============================================
    doc.fontSize(9).font('Helvetica');
    doc.text(`Conditions de paiement: ${facture.conditionsPaiement || 'Paiement à 30 jours'}`, 50, yPosition);
    yPosition += 15;
    
    if (facture.statut === 'payée' && facture.datePaiement) {
      doc.text(`Payée le ${new Date(facture.datePaiement).toLocaleDateString('fr-FR')} par ${facture.modePaiement || 'virement'}`, 50, yPosition);
      yPosition += 15;
    }
    
    if (facture.notes) {
      doc.text(`Notes: ${facture.notes}`, 50, yPosition);
    }
    
    doc.end();
    
    console.log(`✅ PDF généré avec succès pour facture ${facture.numeroFacture}`);
    
  } catch (error) {
    console.error('❌ Erreur génération PDF:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==============================================
// GET /factures/:id/send-email - Version GET simplifiée
// ==============================================
router.get('/:id/send-email', async (req, res) => {
  try {
    console.log(`📧 Demande GET d'envoi email pour facture ${req.params.id}`);
    
    const facture = await Facture.findById(req.params.id).populate('client');
    
    if (!facture) {
      return res.status(404).json({ 
        success: false, 
        message: 'Facture non trouvée' 
      });
    }

    if (!facture.client) {
      return res.status(400).json({ 
        success: false, 
        message: 'Impossible d\'envoyer un email : aucun client associé' 
      });
    }

    const destinataire = facture.client.email;
    
    if (!destinataire) {
      return res.status(400).json({ 
        success: false, 
        message: 'Aucune adresse email disponible pour ce client' 
      });
    }

    // Génération du PDF
    const pdfBuffer = await generatePDF(facture);
    
    // Configuration du transporteur
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    await transporter.verify();
    console.log('✅ Connexion SMTP établie');

    const montantTTC = facture.montantTTC.toFixed(2);
    const dateEmission = new Date(facture.dateEmission).toLocaleDateString('fr-FR');
    
    const mailOptions = {
      from: `"NCE Energie Maroc" <${process.env.EMAIL_USER}>`,
      to: destinataire,
      subject: `💰 Facture ${facture.numeroFacture} - ${dateEmission}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 20px auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }
            .content { padding: 30px; }
            .footer { text-align: center; padding: 30px; background: #f8f9fa; color: #666; font-size: 12px; border-top: 1px solid #ddd; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>⚡ NCE Énergie Maroc</h1>
              <h2>Facture ${facture.numeroFacture}</h2>
            </div>
            <div class="content">
              <p>Bonjour <strong>${facture.client.prenom} ${facture.client.nom}</strong>,</p>
              <p>Votre facture du ${dateEmission} d'un montant de <strong>${montantTTC}DH</strong> est disponible en pièce jointe.</p>
              <p>Cordialement,<br>L'équipe NCE Énergie Maroc</p>
            </div>
            <div class="footer">
              <p>📧 ${process.env.EMAIL_USER}</p>
            </div>
          </div>
        </body>
        </html>
      `,
      attachments: [{
        filename: `facture-${facture.numeroFacture}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf'
      }]
    };

    const info = await transporter.sendMail(mailOptions);
    
    console.log(`✅ Email GET envoyé: ${info.messageId}`);

    res.json({
      success: true,
      message: 'Email envoyé avec succès',
      data: {
        destinataire,
        facture: facture.numeroFacture,
        messageId: info.messageId
      }
    });

  } catch (error) {
    console.error('❌ Erreur envoi email GET:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==============================================
// POST /factures/:id/send-email - Envoyer la facture par email avec PDF
// ==============================================
router.post('/:id/send-email', async (req, res) => {
  try {
    const { email, message } = req.body;
    
    console.log(`📧 Demande POST d'envoi email pour facture ${req.params.id}`);
    
    const facture = await Facture.findById(req.params.id)
      .populate('client')
      .populate('articles.produit');

    if (!facture) {
      return res.status(404).json({ 
        success: false, 
        message: 'Facture non trouvée' 
      });
    }

    if (!facture.client) {
      return res.status(400).json({ 
        success: false, 
        message: 'Impossible d\'envoyer un email : aucun client associé' 
      });
    }

    const destinataire = email || facture.client.email;
    
    if (!destinataire) {
      return res.status(400).json({ 
        success: false, 
        message: 'Aucune adresse email disponible' 
      });
    }

    // Génération du PDF
    const pdfBuffer = await generatePDF(facture);
    
    // Configuration du transporteur
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    await transporter.verify();
    console.log('✅ Connexion SMTP établie');

    const montantTTC = facture.montantTTC.toFixed(2);
    const dateEmission = new Date(facture.dateEmission).toLocaleDateString('fr-FR');
    const dateEcheance = new Date(facture.dateEcheance).toLocaleDateString('fr-FR');
    
    const statutColor = facture.statut === 'payée' ? '#4CAF50' : (facture.statut === 'en_retard' ? '#f44336' : '#FF9800');
    const statutIcon = facture.statut === 'payée' ? '✅' : (facture.statut === 'en_retard' ? '⚠️' : '⏳');
    
    const mailOptions = {
      from: `"NCE Energie Maroc" <${process.env.EMAIL_USER}>`,
      to: destinataire,
      subject: `💰 Facture ${facture.numeroFacture} - ${dateEmission}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 20px auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }
            .content { padding: 30px; }
            .facture-card { background: #f8f9fa; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #667eea; }
            .statut-badge { display: inline-block; padding: 5px 15px; border-radius: 20px; font-weight: bold; color: white; background-color: ${statutColor}; }
            .montant { font-size: 32px; font-weight: bold; color: #667eea; text-align: center; margin: 20px 0; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th { background: #667eea; color: white; padding: 12px; text-align: left; }
            td { padding: 12px; border-bottom: 1px solid #ddd; }
            .totaux { background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0; }
            .total-ligne { display: flex; justify-content: space-between; padding: 8px 0; }
            .total-final { font-size: 20px; font-weight: bold; color: #667eea; border-top: 2px solid #ddd; padding-top: 15px; margin-top: 10px; }
            .button { display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; font-weight: bold; margin: 20px 0; }
            .footer { text-align: center; padding: 30px; background: #f8f9fa; color: #666; font-size: 12px; border-top: 1px solid #ddd; }
            .message-client { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 4px; }
            .info-urgence { color: #dc3545; font-weight: bold; margin-top: 15px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>⚡ NCE Énergie Maroc</h1>
              <h2>Facture ${facture.numeroFacture}</h2>
            </div>
            <div class="content">
              <div class="greeting">Bonjour <strong>${facture.client.prenom} ${facture.client.nom}</strong>,</div>
              <p>Nous vous remercions pour votre confiance. Veuillez trouver ci-dessous les détails de votre facture.</p>
              
              <div class="facture-card">
                <p><strong>📄 Numéro :</strong> ${facture.numeroFacture}</p>
                <p><strong>📅 Date d'émission :</strong> ${dateEmission}</p>
                <p><strong>⏰ Date d'échéance :</strong> ${dateEcheance}</p>
                <p><strong>📊 Statut :</strong> <span class="statut-badge">${statutIcon} ${facture.statut}</span></p>
              </div>
              
              ${message ? `<div class="message-client"><strong>📝 Message :</strong><br>${message}</div>` : ''}
              
              <h3>📦 Détail des articles</h3>
              <table>
                <thead><tr><th>Désignation</th><th>Qté</th><th>Prix HT</th><th>Total HT</th></tr></thead>
                <tbody>
                  ${facture.articles.map(article => `
                    <tr><td>${article.designation}</td><td>${article.quantite}</td><td>${article.prixUnitaireHT.toFixed(2)}DH</td><td>${article.montantHT.toFixed(2)}DH</td></tr>
                  `).join('')}
                </tbody>
              </table>
              
              <div class="totaux">
                <div class="total-ligne"><span>Total HT :</span><span>${facture.montantHT.toFixed(2)}DH</span></div>
                <div class="total-ligne"><span>TVA (20%) :</span><span>${facture.montantTVA.toFixed(2)}DH</span></div>
                <div class="total-ligne total-final"><span>Total TTC :</span><span>${montantTTC}DH</span></div>
              </div>
              
              <div class="montant">${montantTTC}DH</div>
              
              <div style="text-align: center;">
                <a href="${process.env.FRONTEND_URL}/factures/${facture._id}" class="button">📄 Voir ma facture en ligne</a>
              </div>
              
              <p><strong>💳 Conditions de paiement :</strong> ${facture.conditionsPaiement || 'Paiement à 30 jours'}</p>
              ${facture.statut !== 'payée' ? `<p class="info-urgence">⚠️ Merci de procéder au paiement avant le ${dateEcheance}.</p>` : ''}
              ${facture.notes ? `<p><strong>📌 Notes :</strong> ${facture.notes}</p>` : ''}
              
              <p style="margin-top: 30px;">Cordialement,<br><strong>L'équipe NCE Énergie Maroc</strong></p>
            </div>
            <div class="footer">
              <p>NCE Énergie Maroc - Votre partenaire énergétique de confiance</p>
              <p>📧 ${process.env.EMAIL_USER} | 🌐 ${process.env.FRONTEND_URL}</p>
              <p>© ${new Date().getFullYear()} NCE Énergie Maroc - Tous droits réservés</p>
            </div>
          </div>
        </body>
        </html>
      `,
      attachments: [{
        filename: `facture-${facture.numeroFacture}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf'
      }]
    };

    const info = await transporter.sendMail(mailOptions);
    
    console.log(`✅ Email POST envoyé: ${info.messageId}`);
    console.log(`📎 PDF joint: facture-${facture.numeroFacture}.pdf`);

    res.json({
      success: true,
      message: 'Email envoyé avec succès',
      data: {
        destinataire,
        facture: facture.numeroFacture,
        messageId: info.messageId,
        dateEnvoi: new Date()
      }
    });

  } catch (error) {
    console.error('❌ Erreur envoi email POST:', error);
    let errorMessage = 'Erreur lors de l\'envoi de l\'email';
    if (error.code === 'EAUTH') errorMessage = 'Erreur d\'authentification Gmail';
    else if (error.code === 'ESOCKET') errorMessage = 'Erreur de connexion SMTP';
    
    res.status(500).json({ success: false, message: errorMessage, error: error.message });
  }
});

// ==============================================
// FONCTION UTILITAIRE : Génération du PDF pour email
// ==============================================
async function generatePDF(facture) {
  return new Promise((resolve, reject) => {
    try {
      const buffers = [];
      const doc = new PDFDocument({ margin: 50 });
      
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      
      // EN-TÊTE
      doc.fontSize(20).font('Helvetica-Bold').text('FACTURE', 50, 50);
      doc.fontSize(10).font('Helvetica').text(`N° ${facture.numeroFacture}`, 50, 75);
      doc.text(`Date d'émission: ${new Date(facture.dateEmission).toLocaleDateString('fr-FR')}`, 400, 50);
      doc.text(`Date d'échéance: ${new Date(facture.dateEcheance).toLocaleDateString('fr-FR')}`, 400, 65);
      doc.moveTo(50, 95).lineTo(550, 95).stroke();

      // CLIENT
      let y = 120;
      doc.fontSize(12).font('Helvetica-Bold').text('Facturé à :', 50, y);
      y += 20;
      doc.fontSize(10).font('Helvetica');
      
      if (facture.client) {
        doc.text(`${facture.client.prenom || ''} ${facture.client.nom || ''}`, 50, y);
        y += 15;
        if (facture.client.email) {
          doc.text(`Email: ${facture.client.email}`, 50, y);
          y += 15;
        }
      }

      // TABLEAU
      y += 20;
      doc.fontSize(10).font('Helvetica-Bold');
      doc.text('Désignation', 50, y);
      doc.text('Qté', 300, y);
      doc.text('Prix HT', 350, y);
      doc.text('TVA', 420, y);
      doc.text('Total HT', 480, y);
      
      y += 15;
      doc.moveTo(50, y).lineTo(550, y).stroke();
      y += 10;
      
      doc.fontSize(9).font('Helvetica');
      facture.articles.forEach(article => {
        if (y > 700) { doc.addPage(); y = 50; }
        doc.text(article.designation.substring(0, 30), 50, y);
        doc.text(article.quantite.toString(), 300, y);
        doc.text(`${article.prixUnitaireHT.toFixed(2)}DH`, 350, y);
        doc.text(`${article.tva || 20}%`, 420, y);
        doc.text(`${article.montantHT.toFixed(2)}DH`, 480, y);
        y += 20;
      });

      // TOTAUX
      y += 10;
      doc.moveTo(50, y).lineTo(550, y).stroke();
      y += 10;
      
      doc.fontSize(10).font('Helvetica-Bold');
      doc.text('Total HT:', 400, y);
      doc.fontSize(10).font('Helvetica');
      doc.text(`${facture.montantHT.toFixed(2)}DH`, 480, y);
      y += 15;
      
      doc.fontSize(10).font('Helvetica-Bold');
      doc.text('TVA:', 400, y);
      doc.fontSize(10).font('Helvetica');
      doc.text(`${facture.montantTVA.toFixed(2)}DH`, 480, y);
      y += 15;
      
      doc.fontSize(12).font('Helvetica-Bold');
      doc.text('TOTAL TTC:', 400, y);
      doc.fontSize(12).font('Helvetica');
      doc.text(`${facture.montantTTC.toFixed(2)}DH`, 480, y);
      
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

module.exports = router;