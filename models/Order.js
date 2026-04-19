const mongoose = require('mongoose');

// Item schema
const OrderItemSchema = new mongoose.Schema({
  product: {
    _id: { type: String, required: true },
    name: { type: String, required: true },
    nom: { type: String },
    price: { type: Number, required: true, min: 0 },
    promotionPrice: { type: Number, default: null },
    image: { type: String, default: '/assets/products/default.jpg' }
  },
  quantity: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true, min: 0 },
  selected: { type: Boolean, default: true }
}, { _id: false });

// Customer schema
const CustomerSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  phone: { type: String, required: true, trim: true }
}, { _id: false });

// Shipping address schema
const ShippingAddressSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  address: { type: String, required: true, trim: true },
  complement: { type: String, default: '', trim: true },
  postalCode: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  country: { type: String, required: true, default: 'FR', trim: true },
  phone: { type: String, default: '', trim: true },
  email: { type: String, default: '', trim: true },
  method: { type: String, default: 'standard' },
  instructions: { type: String, default: '', trim: true }
}, { _id: false });

// Billing address schema
const BillingAddressSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  address: { type: String, required: true, trim: true },
  complement: { type: String, default: '', trim: true },
  postalCode: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  country: { type: String, required: true, default: 'FR', trim: true }
}, { _id: false });

// Payment schema
const PaymentSchema = new mongoose.Schema({
  method: { 
    type: String, 
    required: true, 
    enum: ['card', 'paypal', 'transfer'],
    trim: true
  },
  status: { 
    type: String, 
    enum: ['pending', 'paid', 'failed', 'refunded'], 
    default: 'pending' 
  },
  transactionId: { type: String, default: '' }
}, { _id: false });

// Delivery schema
const DeliverySchema = new mongoose.Schema({
  method: { type: String, required: true, trim: true },
  cost: { type: Number, required: true, default: 0, min: 0 },
  status: { 
    type: String, 
    enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'], 
    default: 'pending' 
  },
  trackingNumber: { type: String, default: '' }
}, { _id: false });

// Promo code schema
const PromoCodeSchema = new mongoose.Schema({
  code: { type: String, trim: true, uppercase: true },
  discount: { type: Number, default: 0, min: 0 }
}, { _id: false });

// Main Order schema
const OrderSchema = new mongoose.Schema({
  orderNumber: { 
    type: String, 
    unique: true,
    required: true,
    default: function() {
      const date = new Date();
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');
      const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
      return `CMD-${year}${month}${day}-${hours}${minutes}${seconds}-${random}`;
    }
  },
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: false,
    index: true
  },
  customer: { 
    type: CustomerSchema, 
    required: true 
  },
  items: { 
    type: [OrderItemSchema], 
    required: true,
    validate: {
      validator: function(v) {
        return v && Array.isArray(v) && v.length > 0;
      },
      message: 'La commande doit contenir au moins un article'
    }
  },
  shipping: { 
    type: ShippingAddressSchema, 
    required: true 
  },
  billing: { 
    type: BillingAddressSchema, 
    required: true 
  },
  payment: { 
    type: PaymentSchema, 
    required: true 
  },
  delivery: { 
    type: DeliverySchema, 
    required: true 
  },
  promoCode: { 
    type: PromoCodeSchema, 
    default: null 
  },
  notes: { 
    type: String, 
    default: '', 
    trim: true 
  },
  subtotal: { 
    type: Number, 
    required: true, 
    min: 0 
  },
  discount: { 
    type: Number, 
    required: true, 
    default: 0, 
    min: 0 
  },
  shippingCost: { 
    type: Number, 
    required: true, 
    default: 0, 
    min: 0 
  },
  total: { 
    type: Number, 
    required: true, 
    min: 0 
  },
  status: { 
    type: String, 
    enum: ['pending', 'confirmed', 'processing', 'completed', 'cancelled'], 
    default: 'pending' 
  },
  createdAt: { 
    type: Date, 
    default: Date.now,
    index: true
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Middleware to update updatedAt
OrderSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Static method to generate order number
OrderSchema.statics.generateOrderNumber = function() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `CMD-${year}${month}${day}-${random}`;
};

module.exports = mongoose.model('Order', OrderSchema);