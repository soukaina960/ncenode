const mongoose = require('mongoose');

const articleSchema = new mongoose.Schema({
  produit: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  designation: {
    type: String,
    required: true
  },
  quantite: {
    type: Number,
    required: true,
    min: [1, 'La quantité doit être supérieure à 0']
  },
  prixUnitaireHT: {
    type: Number,
    required: true,
    min: [0, 'Le prix doit être positif']
  },
  tva: {
    type: Number,
    default: 20,
    min: 0,
    max: 100
  },
  montantHT: {
    type: Number,
    required: true
  },
  montantTTC: {
    type: Number,
    required: true
  }
});

const factureSchema = new mongoose.Schema({
  numeroFacture: {
    type: String,
    required: true,
    unique: true
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',  // CHANGÉ: Maintenant on référence User au lieu de Client
    required: [true, 'Le client est obligatoire'],
    index: true
  },
  dateEmission: {
    type: Date,
    default: Date.now,
    required: true
  },
  dateEcheance: {
    type: Date,
    required: true
  },
  statut: {
    type: String,
    enum: ['brouillon', 'en_attente', 'payée', 'en_retard', 'annulée'],
    default: 'en_attente'
  },
  articles: [articleSchema],
  montantHT: {
    type: Number,
    required: true,
    default: 0
  },
  montantTVA: {
    type: Number,
    required: true,
    default: 0
  },
  montantTTC: {
    type: Number,
    required: true,
    default: 0
  },
  notes: {
    type: String,
    default: ''
  },
  conditionsPaiement: {
    type: String,
    default: 'Paiement à 30 jours'
  },
  modePaiement: {
    type: String,
    enum: ['carte', 'virement', 'especes', 'cheque', null],
    default: null
  },
  datePaiement: {
    type: Date
  }
}, {
  timestamps: true
});

// Index pour la recherche
factureSchema.index({ numeroFacture: 'text' });
factureSchema.index({ dateEmission: -1 });
factureSchema.index({ statut: 1 });

module.exports = mongoose.model('Facture', factureSchema);