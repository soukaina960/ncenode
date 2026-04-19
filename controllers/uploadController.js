const Product = require('../models/Product');
const fs = require('fs');
const path = require('path');

// @desc    Upload une image principale pour un produit
// @route   POST /api/products/:id/upload-main-image
// @access  Private/Admin
// @desc    Upload une image principale pour un produit
// @route   POST /api/products/:id/upload-main-image
// @access  Private/Admin
exports.uploadMainImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez sélectionner une image'
      });
    }

    const product = await Product.findById(req.params.id);
    
    if (!product) {
      fs.unlinkSync(req.file.path);
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé'
      });
    }

    // Supprimer l'ancienne image
    if (product.mainImage && !product.mainImage.includes('default')) {
      const oldImagePath = path.join(__dirname, '../uploads/products', path.basename(product.mainImage));
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
    }

    // IMPORTANT: Utiliser le chemin /uploads/products/
    const imagePath = '/uploads/products/' + req.file.filename;
    product.mainImage = imagePath;
    
    if (req.user && req.user.id) {
      product.lastUpdatedBy = req.user.id;
    }
    
    await product.save();

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    
    res.status(200).json({
      success: true,
      message: 'Image téléchargée avec succès',
      data: {
        imageUrl: `${baseUrl}${imagePath}`,
        imagePath: imagePath
      }
    });

  } catch (error) {
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Erreur lors de l\'upload:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du téléchargement de l\'image',
      error: error.message
    });
  }
};
// @desc    Upload plusieurs images pour un produit
// @route   POST /api/products/:id/upload-images
// @access  Private/Admin
exports.uploadMultipleImages = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez sélectionner au moins une image'
      });
    }

    const product = await Product.findById(req.params.id);
    
    if (!product) {
      // Supprimer toutes les images uploadées
      req.files.forEach(file => fs.unlinkSync(file.path));
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé'
      });
    }

    // Ajouter les nouvelles images
    const imagePaths = req.files.map(file => '/uploads/' + file.filename);
    product.images = [...(product.images || []), ...imagePaths];
    
    if (req.user && req.user.id) {
      product.lastUpdatedBy = req.user.id;
    }
    
    await product.save();

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const imageUrls = imagePaths.map(path => `${baseUrl}${path}`);

    res.status(200).json({
      success: true,
      message: `${req.files.length} image(s) téléchargée(s) avec succès`,
      data: {
        imageUrls: imageUrls,
        imagePaths: imagePaths
      }
    });

  } catch (error) {
    // En cas d'erreur, supprimer toutes les images uploadées
    if (req.files) {
      req.files.forEach(file => {
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
    }
    
    console.error('Erreur lors de l\'upload multiple:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du téléchargement des images',
      error: error.message
    });
  }
};

// @desc    Supprimer une image d'un produit
// @route   DELETE /api/products/:id/images/:imageName
// @access  Private/Admin
exports.deleteImage = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé'
      });
    }

    const imageName = req.params.imageName;
    const imagePath = `/uploads/${imageName}`;

    // Vérifier si c'est l'image principale
    if (product.mainImage === imagePath) {
      // Remplacer par l'image par défaut
      product.mainImage = '/uploads/default-product.jpg';
    } else {
      // Supprimer des images supplémentaires
      product.images = (product.images || []).filter(img => img !== imagePath);
    }

    // Supprimer le fichier physique (chercher dans tous les dossiers possibles)
    const possiblePaths = [
      path.join(__dirname, '../public/uploads', imageName),
      path.join(__dirname, '../uploads', imageName),
      path.join(__dirname, '../public/uploads/temp', imageName),
      path.join(__dirname, '../uploads/temp', imageName)
    ];
    
    for (const fullPath of possiblePaths) {
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
        break;
      }
    }

    await product.save();

    res.status(200).json({
      success: true,
      message: 'Image supprimée avec succès'
    });

  } catch (error) {
    console.error('Erreur lors de la suppression:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de l\'image',
      error: error.message
    });
  }
};

// @desc    Upload temporaire d'image (pour nouveaux produits)
// @route   POST /api/uploads/temp
// @access  Private/Admin
exports.uploadTempImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez sélectionner une image'
      });
    }

    // Chemin de l'image temporaire
    const imagePath = '/uploads/temp/' + req.file.filename;
    const baseUrl = `${req.protocol}://${req.get('host')}`;

    res.status(200).json({
      success: true,
      message: 'Image temporaire téléchargée avec succès',
      data: {
        imageUrl: `${baseUrl}${imagePath}`,
        imagePath: imagePath,
        filename: req.file.filename
      }
    });

  } catch (error) {
    if (req.file) {
      const filePath = path.join(__dirname, '../public/uploads/temp', req.file.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Upload plusieurs images temporaires
// @route   POST /api/uploads/temp/multiple
// @access  Private/Admin
exports.uploadMultipleTempImages = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez sélectionner au moins une image'
      });
    }

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const images = req.files.map(file => ({
      filename: file.filename,
      imagePath: '/uploads/temp/' + file.filename,
      imageUrl: `${baseUrl}/uploads/temp/${file.filename}`,
      size: file.size
    }));

    res.status(200).json({
      success: true,
      message: `${req.files.length} image(s) temporaire(s) téléchargée(s)`,
      data: { images }
    });

  } catch (error) {
    if (req.files) {
      req.files.forEach(file => {
        const filePath = path.join(__dirname, '../public/uploads/temp', file.filename);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Supprimer une image temporaire
// @route   DELETE /api/uploads/temp/:filename
// @access  Private/Admin
exports.deleteTempImage = async (req, res) => {
  try {
    const filename = req.params.filename;
    const possiblePaths = [
      path.join(__dirname, '../public/uploads/temp', filename),
      path.join(__dirname, '../uploads/temp', filename)
    ];
    
    let deleted = false;
    for (const filePath of possiblePaths) {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        deleted = true;
        break;
      }
    }

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Image temporaire non trouvée'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Image temporaire supprimée'
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Nettoyer les vieilles images temporaires
// @route   POST /api/uploads/temp/clean
// @access  Private/Admin
exports.cleanTempImages = async (req, res) => {
  try {
    const tempDirs = [
      path.join(__dirname, '../public/uploads/temp'),
      path.join(__dirname, '../uploads/temp')
    ];
    
    const maxAge = 24 * 60 * 60 * 1000; // 24h
    const now = Date.now();
    let deletedCount = 0;

    for (const tempDir of tempDirs) {
      if (!fs.existsSync(tempDir)) continue;
      
      const files = fs.readdirSync(tempDir);
      files.forEach(file => {
        const filePath = path.join(tempDir, file);
        const stats = fs.statSync(filePath);
        if (now - stats.mtimeMs > maxAge) {
          fs.unlinkSync(filePath);
          deletedCount++;
        }
      });
    }

    res.json({
      success: true,
      data: { deletedCount }
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};