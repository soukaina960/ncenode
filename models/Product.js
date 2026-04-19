// models/Product.js
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  // Identifiants
  code: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  
  // Informations de base
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  shortDescription: String,
  
  // Prix et stock
  price: {
    type: Number,
    required: true,
    min: 0
  },
  discountPrice: Number,
  inStock: {
    type: Boolean,
    default: true
  },
  stockQuantity: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Catégorisation
  category: {
    type: String,
    required: true,
    enum: [
      'Network Cameras',
      'HDCVI Cameras',
      'PTZ Cameras',
      'Thermal Cameras',
      'Network Recorders',
      'Access Control',
      'Video Intercom',
      'Software',
      'Accessories'
    ]
  },
  subcategory: String,
  tags: [String],
  
  // Images
  mainImage: {
    type: String,
    default: '/assets/products/default.jpg'
  },
  images: [String],
  
  // Spécifications techniques
  brand: {
    type: String,
    default: 'Dahua Technology'
  },
  model: String,
  appearance: {
    type: String,
    enum: ['Bullet', 'Dome', 'Turret', 'Box', 'PTZ', 'Cylinder', 'Mini'],
    required: true
  },
  resolution: {
    type: String,
    enum: ['1MP', '2MP', '4MP', '5MP', '8MP', '4K', '8K', '12MP', 'Thermal']
  },
  lensType: {
    type: String,
    enum: ['Fixed', 'Varifocal', 'Motorized', 'Zoom']
  },
  lensFocalLength: String,
  protectionLevel: {
    type: String,
    enum: ['IP66', 'IP67', 'IP68', 'IK10', 'IK08', 'N/A']
  },
  wirelessNetwork: {
    type: Boolean,
    default: false
  },
  wifiStandard: String,
  illuminationDistance: String,
  illuminatorType: {
    type: String,
    enum: ['IR', 'White Light', 'Smart IR', 'Laser', 'No IR']
  },
  nightVision: Boolean,
  wdr: {
    type: Boolean,
    default: false
  },
  wdrType: String,
  aiFunction: [{
    type: String,
    enum: [
      'Face Detection',
      'People Counting',
      'Intrusion Detection',
      'Vehicle Detection',
      'ANPR',
      'Heat Mapping',
      'Crowd Detection',
      'Missing Object Detection',
      'Audio Detection',
      'Virtual Line Detection',
      'Auto Tracking',
      '3D Tracking',
      'Radar Detection',
      'Quick Zoom',
      'Target Lock',
      'Temperature Detection',
      'Thermal',
      'Temperature Alarm',
      'Fire Detection',
      'Temperature Screening',
      'Long Distance Detection'


    ]
  }],
  powerSupply: {
    type: String,
    enum: ['PoE', 'PoE+', 'PoE++', 'DC12V', 'AC24V', 'Battery', 'Solar']
  },
  powerConsumption: String,
  
  // Installation
  installationType: {
    type: String,
    enum: ['Wall', 'Ceiling', 'Pole', 'Desk', 'Vehicle']
  },
  mountType: String,
  dimensions: String,
  weight: String,
  operatingTemperature: String,
  storageTemperature: String,
  
  // Conformité
  certifications: [String],
  warranty: {
    type: String,
    default: '3 years'
  },
  
  // Commercial
  isFeatured: {
    type: Boolean,
    default: false
  },
  isNew: {
    type: Boolean,
    default: false
  },
  isBestSeller: {
    type: Boolean,
    default: false
  },
  
  // Métadonnées
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Analytics
  views: {
    type: Number,
    default: 0
  },
  clicks: {
    type: Number,
    default: 0
  },
  orders: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes pour la performance
productSchema.index({ code: 1 });
productSchema.index({ category: 1, appearance: 1 });
productSchema.index({ price: 1 });
productSchema.index({ inStock: 1 });
productSchema.index({ isFeatured: 1 });
productSchema.index({ isBestSeller: 1 });
productSchema.index({ tags: 1 });
productSchema.index({ createdAt: -1 });

// Virtual pour savoir si un produit est en promotion
productSchema.virtual('hasDiscount').get(function() {
  return this.discountPrice && this.discountPrice < this.price;
});

// Virtual pour calculer le pourcentage de réduction
productSchema.virtual('discountPercentage').get(function() {
  if (!this.hasDiscount) return 0;
  return Math.round(((this.price - this.discountPrice) / this.price) * 100);
});

// Middleware pour mettre à jour updatedAt
productSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Product', productSchema);