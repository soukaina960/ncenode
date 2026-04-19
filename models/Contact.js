const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
  service: {
    type: String,
    required: true,
    enum: ['interphone', 'securite', 'energie', 'acces', 'autre']
  },
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  message: {
    type: String,
    required: true
  },
  projectType: {
    type: String,
    enum: ['residential', 'commercial', 'industrial'],
    required: true
  },
  status: {
    type: String,
    enum: ['new', 'read', 'replied', 'archived'],
    default: 'new'
  },
  ipAddress: String,
  userAgent: String
}, {
  timestamps: true
});

contactSchema.index({ email: 1, createdAt: -1 });

const Contact =
  mongoose.models.Contact || mongoose.model('Contact', contactSchema);

module.exports = Contact;
