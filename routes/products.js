// routes/products.js
const express = require('express');
const router = express.Router();
const path = require('path');
const multer = require('multer');
const fs = require('fs');

// IMPORT CORRIGÉ - Utilisez auth et adminAuth au lieu de protect et authorize
const { auth, adminAuth } = require('../middleware/auth');

const productController = require('../controllers/productController');
const { 
  uploadMainImage, 
  uploadMultipleImages, 
  deleteImage 
} = require('../controllers/uploadController');

// =============================
// CONFIGURATION MULTER
// =============================

// Créer le dossier uploads/products s'il n'existe pas
const uploadDir = 'uploads/products';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9.]/g, '_');
    cb(null, Date.now() + '-' + cleanName);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Seules les images sont autorisées'), false);
  }
};

const upload = multer({ 
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB max
});

// =============================
// ROUTES PUBLIQUES
// =============================
router.get('/', productController.getAllProducts);
router.get('/:id', productController.getProductById);

// =============================
// ROUTES ADMIN (gestion des produits)
// =============================
router.post(
  '/',
  auth,           // ← Changé: protect → auth
  adminAuth,      // ← Changé: authorize('admin') → adminAuth
  upload.single('mainImage'),
  productController.createProduct
);

router.put(
  '/:id',
  auth,           // ← Changé: protect → auth
  adminAuth,      // ← Changé: authorize('admin') → adminAuth
  upload.single('mainImage'),
  productController.updateProduct
);

router.delete(
  '/:id',
  auth,           // ← Changé: protect → auth
  adminAuth,      // ← Changé: authorize('admin') → adminAuth
  productController.deleteProduct
);

// =============================
// ROUTES ADMIN (gestion des images)
// =============================
router.post(
  '/:id/upload-main-image',
//   auth,           // ← Changé: protect → auth
//   adminAuth,      // ← Changé: authorize('admin') → adminAuth
  upload.single('image'),
  uploadMainImage
);

router.post(
  '/:id/upload-images',
//   auth,           // ← Changé: protect → auth
//   adminAuth,      // ← Changé: authorize('admin') → adminAuth
  upload.array('images', 10),
  uploadMultipleImages
);

router.delete(
  '/:id/images/:imageName',
  auth,           // ← Changé: protect → auth
  adminAuth,      // ← Changé: authorize('admin') → adminAuth
  deleteImage
);

module.exports = router;