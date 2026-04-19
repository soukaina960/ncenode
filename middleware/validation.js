const { body, validationResult } = require('express-validator');

// Validation pour le formulaire de contact
exports.validateContact = [
  body('firstName')
    .notEmpty()
    .withMessage('Le prénom est requis')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Le prénom doit contenir entre 2 et 50 caractères'),
  
  body('lastName')
    .notEmpty()
    .withMessage('Le nom est requis')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Le nom doit contenir entre 2 et 50 caractères'),
  
  body('email')
    .notEmpty()
    .withMessage('L\'email est requis')
    .isEmail()
    .withMessage('Email invalide')
    .normalizeEmail(),
  
  body('phone')
    .notEmpty()
    .withMessage('Le téléphone est requis')
    .matches(/^[0-9+\-\s()]{10,}$/)
    .withMessage('Numéro de téléphone invalide'),
  
  body('message')
    .notEmpty()
    .withMessage('Le message est requis')
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Le message doit contenir entre 10 et 1000 caractères'),
  
  body('service')
    .notEmpty()
    .withMessage('Le service est requis')
    .isIn(['Caméras', 'Enregistreurs', 'Accessoires', 'Installation', 'Maintenance', 'Conseil'])
    .withMessage('Service invalide'),
  
  body('projectType')
    .notEmpty()
    .withMessage('Le type de projet est requis')
    .isIn(['particulier', 'professionnel', 'entreprise'])
    .withMessage('Type de projet invalide'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Champs invalides',
        errors: errors.array()
      });
    }
    next();
  }
];

// Validation pour la réservation
exports.validateReservation = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('Au moins un produit est requis'),
  
  body('items.*.productId')
    .isMongoId()
    .withMessage('ID de produit invalide'),
  
  body('items.*.quantity')
    .isInt({ min: 1, max: 100 })
    .withMessage('La quantité doit être entre 1 et 100'),
  
  body('notes')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Les notes ne peuvent pas dépasser 500 caractères'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Erreur de validation de la réservation',
        errors: errors.array()
      });
    }
    next();
  }
];

// Validation pour la connexion
exports.validateLogin = [
  body('email')
    .notEmpty()
    .withMessage('L\'email est requis')
    .isEmail()
    .withMessage('Email invalide')
    .normalizeEmail(),
  
  body('password')
    .notEmpty()
    .withMessage('Le mot de passe est requis')
    .isLength({ min: 6 })
    .withMessage('Le mot de passe doit contenir au moins 6 caractères'),
  
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Erreur de validation de la connexion',
        errors: errors.array()
      });
    }
    next();
  }
];

// Validation pour l'inscription
exports.validateRegister = [
  body('name')
    .notEmpty()
    .withMessage('Le nom est requis')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Le nom doit contenir entre 2 et 50 caractères'),
  
  body('email')
    .notEmpty()
    .withMessage('L\'email est requis')
    .isEmail()
    .withMessage('Email invalide')
    .normalizeEmail(),
  
  body('password')
    .notEmpty()
    .withMessage('Le mot de passe est requis')
    .isLength({ min: 6 })
    .withMessage('Le mot de passe doit contenir au moins 6 caractères')
    .matches(/\d/)
    .withMessage('Le mot de passe doit contenir au moins un chiffre')
    .matches(/[A-Z]/)
    .withMessage('Le mot de passe doit contenir au moins une majuscule'),
  
  body('phone')
    .optional()
    .matches(/^[0-9+\-\s()]{10,}$/)
    .withMessage('Numéro de téléphone invalide'),
  
  body('address')
    .optional()
    .isObject(),
  
  body('address.street')
    .optional()
    .isString()
    .trim(),
  
  body('address.city')
    .optional()
    .isString()
    .trim(),
  
  body('address.postalCode')
    .optional()
    .matches(/^[0-9]{5}$/)
    .withMessage('Code postal invalide (5 chiffres)'),
  
  body('address.country')
    .optional()
    .isString()
    .trim(),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Erreur de validation de l\'inscription',
        errors: errors.array()
      });
    }
    next();
  }
];

// Validation pour la mise à jour du profil
exports.validateUpdateProfile = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Le nom doit contenir entre 2 et 50 caractères'),
  
  body('phone')
    .optional()
    .matches(/^[0-9+\-\s()]{10,}$/)
    .withMessage('Numéro de téléphone invalide'),
  
  body('address')
    .optional()
    .isObject(),
  
  body('address.street')
    .optional()
    .isString()
    .trim(),
  
  body('address.city')
    .optional()
    .isString()
    .trim(),
  
  body('address.postalCode')
    .optional()
    .matches(/^[0-9]{5}$/)
    .withMessage('Code postal invalide (5 chiffres)'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Erreur de validation du profil',
        errors: errors.array()
      });
    }
    next();
  }
];

// Validation pour le changement de mot de passe
exports.validatePasswordChange = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Le mot de passe actuel est requis'),
  
  body('newPassword')
    .notEmpty()
    .withMessage('Le nouveau mot de passe est requis')
    .isLength({ min: 6 })
    .withMessage('Le nouveau mot de passe doit contenir au moins 6 caractères')
    .matches(/\d/)
    .withMessage('Le nouveau mot de passe doit contenir au moins un chiffre')
    .matches(/[A-Z]/)
    .withMessage('Le nouveau mot de passe doit contenir au moins une majuscule')
    .custom((value, { req }) => {
      if (value === req.body.currentPassword) {
        throw new Error('Le nouveau mot de passe doit être différent de l\'ancien');
      }
      return true;
    }),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Erreur de validation du mot de passe',
        errors: errors.array()
      });
    }
    next();
  }
];

// Validation pour les filtres de produits
exports.validateProductFilters = [
  body('category')
    .optional()
    .isIn(['Caméras', 'Enregistreurs', 'Accessoires', 'Câbles', 'Alimentations'])
    .withMessage('Catégorie invalide'),
  
  body('minPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Prix minimum invalide'),
  
  body('maxPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Prix maximum invalide')
    .custom((value, { req }) => {
      if (req.body.minPrice && value < req.body.minPrice) {
        throw new Error('Le prix maximum doit être supérieur au prix minimum');
      }
      return true;
    }),
  
  body('inStock')
    .optional()
    .isBoolean()
    .withMessage('Valeur inStock invalide'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Erreur de validation des filtres',
        errors: errors.array()
      });
    }
    next();
  }
];