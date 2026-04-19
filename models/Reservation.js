const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema({
  reservationNumber: {
    type: String,
    required: true,
    unique: true
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Le client est requis']
  },
  products: [{
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'La quantité minimale est 1']
    },
    priceAtReservation: {
      type: Number,
      required: true
    },
    nameAtReservation: String,
    codeAtReservation: String
  }],
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: {
      values: ['pending', 'confirmed', 'cancelled', 'expired', 'completed'],
      message: 'Statut invalide'
    },
    default: 'pending'
  },
  reservationDate: {
    type: Date,
    default: Date.now
  },
  expirationDate: {
    type: Date,
    required: true
  },
  notes: {
    type: String,
    maxlength: [500, 'Les notes ne peuvent pas dépasser 500 caractères']
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'transfer'],
    default: 'cash'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed'],
    default: 'pending'
  },
  pickupDate: Date,
  cancelledAt: Date,
  cancellationReason: String,
  confirmedAt: Date
}, {
  timestamps: true
});

// Générer un numéro de réservation unique avant la sauvegarde
reservationSchema.pre('save', async function(next) {
  if (!this.reservationNumber) {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    
    this.reservationNumber = `RES${year}${month}${day}-${random}`;
  }
  next();
});

// Index pour améliorer les performances des requêtes
reservationSchema.index({ client: 1, status: 1 });
reservationSchema.index({ reservationNumber: 1 });
reservationSchema.index({ expirationDate: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Reservation', reservationSchema);