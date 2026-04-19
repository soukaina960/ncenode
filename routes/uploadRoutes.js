const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { adminAuth } = require('../middleware/auth');

const uploadController = require('../controllers/uploadController');

console.log('📦 uploadController importé:', Object.keys(uploadController));

// Configuration de Multer pour l'upload temporaire
const tempStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../public/uploads/temp');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, 'temp-' + uniqueSuffix + ext);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Format de fichier non supporté. Utilisez JPG, PNG, GIF ou WEBP.'), false);
  }
};

const upload = multer({
  storage: tempStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: fileFilter
});

// Middleware de validation des handlers
const validateHandler = (handler, name) => {
  if (typeof handler !== 'function') {
    console.error(`❌ Erreur: ${name} n'est pas une fonction`);
    return false;
  }
  console.log(`✅ Handler ${name} valide`);
  return true;
};

// ==================== ROUTES UPLOAD TEMPORAIRE ====================

// Route upload temporaire (pour nouveaux produits)
if (validateHandler(uploadController.uploadTempImage, 'uploadTempImage')) {
  router.post(
    '/temp',
    adminAuth,
    upload.single('image'),
    uploadController.uploadTempImage
  );
  console.log('✅ Route POST /api/uploads/temp initialisée');
}

// Route upload multiple temporaire
if (validateHandler(uploadController.uploadMultipleTempImages, 'uploadMultipleTempImages')) {
  router.post(
    '/temp/multiple',
    adminAuth,
    upload.array('images', 10),
    uploadController.uploadMultipleTempImages
  );
  console.log('✅ Route POST /api/uploads/temp/multiple initialisée');
}

// Route suppression image temporaire
if (validateHandler(uploadController.deleteTempImage, 'deleteTempImage')) {
  router.delete(
    '/temp/:filename',
    adminAuth,
    uploadController.deleteTempImage
  );
  console.log('✅ Route DELETE /api/uploads/temp/:filename initialisée');
}

// Route nettoyage images temporaires
if (validateHandler(uploadController.cleanTempImages, 'cleanTempImages')) {
  router.post(
    '/temp/clean',
    adminAuth,
    uploadController.cleanTempImages
  );
  console.log('✅ Route POST /api/uploads/temp/clean initialisée');
}

// Route migration image temporaire
if (validateHandler(uploadController.migrateTempImage, 'migrateTempImage')) {
  router.post(
    '/temp/migrate/:filename',
    adminAuth,
    uploadController.migrateTempImage
  );
  console.log('✅ Route POST /api/uploads/temp/migrate/:filename initialisée');
}

// Route de test simple (sans adminAuth)
router.post('/test', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ 
      success: false, 
      message: 'Pas de fichier' 
    });
  }
  res.json({
    success: true,
    data: {
      imagePath: '/uploads/temp/' + req.file.filename,
      filename: req.file.filename
    }
  });
});
console.log('✅ Route POST /api/uploads/test initialisée');

module.exports = router;