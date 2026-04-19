const mongoose = require('mongoose');

/**
 * Modèle Client - Stocke les informations spécifiques au client
 * Les informations de base (nom, email, téléphone) sont dans le modèle User
 */
const clientSchema = new mongoose.Schema({
  // Référence vers l'utilisateur (informations de base)
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'La référence utilisateur est requise'],
    unique: true // Un utilisateur ne peut avoir qu'un seul profil client
  },

  // Type de client
  typeClient: {
    type: String,
    enum: {
      values: ['particulier', 'professionnel', 'entreprise'],
      message: 'Type de client invalide'
    },
    default: 'particulier'
  },

  // Préférences du client
  preferences: {
    newsletter: {
      type: Boolean,
      default: false
    },
    notifications: {
      type: Boolean,
      default: true
    },
    langue: {
      type: String,
      enum: ['fr', 'en', 'ar'],
      default: 'fr'
    },
    modePaiementPrefere: {
      type: String,
      enum: ['carte', 'virement', 'cheque', 'especes'],
      default: 'carte'
    }
  },

  // Historique des commandes (factures)
  historiqueCommandes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Facture'
  }],

  // Projets associés au client
  projets: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Projet'
  }],

  // Notes administratives (pour les commerciaux)
  notesAdmin: [{
    date: {
      type: Date,
      default: Date.now
    },
    note: {
      type: String,
      required: true
    },
    auteur: {
      type: String,
      required: true
    }
  }],

  // Statistiques client
  statistiques: {
    totalAchats: {
      type: Number,
      default: 0
    },
    nombreFactures: {
      type: Number,
      default: 0
    },
    dernierAchat: {
      type: Date
    },
    montantMoyen: {
      type: Number,
      default: 0
    }
  },

  // Statut du compte client
  estActif: {
    type: Boolean,
    default: true
  },

  // Date de dernière activité
  derniereActivite: {
    type: Date,
    default: Date.now
  }

}, {
  timestamps: true, // Ajoute createdAt et updatedAt automatiquement
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index pour améliorer les performances des recherches
clientSchema.index({ userId: 1 });
clientSchema.index({ 'statistiques.dernierAchat': -1 });
clientSchema.index({ typeClient: 1 });

// Middleware pre-save pour mettre à jour derniereActivite
clientSchema.pre('save', function(next) {
  this.derniereActivite = new Date();
  next();
});

// Méthode pour ajouter une facture à l'historique
clientSchema.methods.ajouterFacture = async function(factureId, montant) {
  this.historiqueCommandes.push(factureId);
  
  // Mettre à jour les statistiques
  this.statistiques.nombreFactures += 1;
  this.statistiques.totalAchats += montant;
  this.statistiques.dernierAchat = new Date();
  this.statistiques.montantMoyen = this.statistiques.totalAchats / this.statistiques.nombreFactures;
  
  return this.save();
};

// Méthode pour obtenir les informations complètes du client (avec User)
clientSchema.methods.getInfosCompletes = async function() {
  await this.populate('userId', 'nom prenom email telephone adresse');
  return {
    _id: this._id,
    user: this.userId,
    typeClient: this.typeClient,
    preferences: this.preferences,
    historiqueCommandes: this.historiqueCommandes,
    projets: this.projets,
    statistiques: this.statistiques
  };
};

// Middleware pour nettoyer les données sensibles
clientSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Client', clientSchema);