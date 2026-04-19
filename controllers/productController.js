const Product = require('../models/Product');
const { transformProductsUrls, transformImageUrls } = require('../utils/imageUtils');

// @desc    Récupérer tous les produits avec filtres
// @route   GET /api/products
// @access  Public
// productController.js - modification de getAllProducts
exports.getAllProducts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;
    
    // Construire le filtre
    let filter = {};
    
    // Filtres de base
    if (req.query.category) filter.category = req.query.category;
    if (req.query.appearance) filter.appearance = req.query.appearance;
    if (req.query.resolution) filter.resolution = req.query.resolution;
    if (req.query.lensType) filter.lensType = req.query.lensType;
    if (req.query.protectionLevel) filter.protectionLevel = req.query.protectionLevel;
    if (req.query.illuminatorType) filter.illuminatorType = req.query.illuminatorType;
    
    // Filtres de prix
    if (req.query.minPrice || req.query.maxPrice) {
      filter.price = {};
      if (req.query.minPrice) filter.price.$gte = parseFloat(req.query.minPrice);
      if (req.query.maxPrice) filter.price.$lte = parseFloat(req.query.maxPrice);
    }
    
    // Filtres booléens
    if (req.query.wirelessNetwork === 'true') filter.wirelessNetwork = true;
    if (req.query.wdr === 'true') filter.wdr = true;
    if (req.query.inStock === 'true') filter.inStock = true;
    if (req.query.featured === 'true') filter.isFeatured = true;
    if (req.query.new === 'true') filter.isNew = true;
    
    // Filtre par fonctions AI
    if (req.query.aiFunctions) {
      const aiFunctions = req.query.aiFunctions.split(',');
      filter.aiFunction = { $all: aiFunctions };
    }
    
    // Recherche
    if (req.query.search) {
      filter.$or = [
        { code: { $regex: req.query.search, $options: 'i' } },
        { name: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
        { tags: { $regex: req.query.search, $options: 'i' } }
      ];
    }
    
    // Tri
    let sort = { createdAt: -1 };
    if (req.query.sort) {
      switch(req.query.sort) {
        case 'price-asc':
          sort = { price: 1 };
          break;
        case 'price-desc':
          sort = { price: -1 };
          break;
        case 'name-asc':
          sort = { name: 1 };
          break;
        case 'name-desc':
          sort = { name: -1 };
          break;
        case 'newest':
          sort = { createdAt: -1 };
          break;
        case 'popular':
          sort = { orders: -1 };
          break;
      }
    }
    
    // Récupérer les produits
    const products = await Product.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .select('-__v -createdBy -lastUpdatedBy');
    
    // Transformer les URLs d'images
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const transformedProducts = transformProductsUrls(products, baseUrl);
    
    // Compter le total
    const total = await Product.countDocuments(filter);
    
    // Récupérer les options de filtres
    const filterOptions = {
      categories: await Product.distinct('category'),
      appearances: await Product.distinct('appearance'),
      resolutions: await Product.distinct('resolution'),
      lensTypes: await Product.distinct('lensType'),
      protectionLevels: await Product.distinct('protectionLevel'),
      illuminatorTypes: await Product.distinct('illuminatorType'),
      aiFunctions: await Product.distinct('aiFunction'),
      priceRange: {
        minPrice: await Product.findOne().sort({ price: 1 }).select('price').then(p => p?.price || 0),
        maxPrice: await Product.findOne().sort({ price: -1 }).select('price').then(p => p?.price || 5000)
      }
    };
    
    res.status(200).json({
      success: true,
      count: transformedProducts.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      data: transformedProducts,
      filterOptions
    });
    
  } catch (error) {
    console.error('Erreur lors de la récupération des produits:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur',
      error: error.message
    });
  }
};
// @desc    Récupérer un produit par ID
// @route   GET /api/products/:id
// @access  Public
exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('lastUpdatedBy', 'name email');
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé'
      });
    }
    
    // Transformer les URLs d'images
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const transformedProduct = transformImageUrls(product, baseUrl);
    
    // Incrémenter les vues sur l'objet original
    product.views += 1;
    await product.save();
    
    res.status(200).json({
      success: true,
      data: transformedProduct // Retourner le produit transformé
    });
    
  } catch (error) {
    console.error('Erreur lors de la récupération du produit:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur',
      error: error.message
    });
  }
};

// @desc    Récupérer un produit par code
// @route   GET /api/products/code/:code
// @access  Public
exports.getProductByCode = async (req, res) => {
  try {
    const product = await Product.findOne({ code: req.params.code.toUpperCase() });
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé'
      });
    }
    
    // Transformer les URLs d'images
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const transformedProduct = transformImageUrls(product, baseUrl);
    
    res.status(200).json({
      success: true,
      data: transformedProduct
    });
    
  } catch (error) {
    console.error('Erreur lors de la récupération du produit:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur',
      error: error.message
    });
  }
};

// @desc    Créer un nouveau produit
// @route   POST /api/products
// @access  Private/Admin
exports.createProduct = async (req, res) => {
  try {
    req.body.code = req.body.code.toUpperCase();
    req.body.createdBy = req.user.id;
    req.body.lastUpdatedBy = req.user.id;
    
    const product = await Product.create(req.body);
    
    // Transformer les URLs d'images pour la réponse
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const transformedProduct = transformImageUrls(product, baseUrl);
    
    res.status(201).json({
      success: true,
      message: 'Produit créé avec succès',
      data: transformedProduct
    });
    
  } catch (error) {
    console.error('Erreur lors de la création du produit:', error);
    
    // Gérer les erreurs de duplication de code
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Un produit avec ce code existe déjà'
      });
    }
    
    res.status(400).json({
      success: false,
      message: 'Erreur lors de la création',
      error: error.message
    });
  }
};

// @desc    Mettre à jour un produit
// @route   PUT /api/products/:id
// @access  Private/Admin
exports.updateProduct = async (req, res) => {
  try {
    if (req.body.code) {
      req.body.code = req.body.code.toUpperCase();
    }
    req.body.lastUpdatedBy = req.user.id;
    req.body.updatedAt = Date.now();
    
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé'
      });
    }
    
    // Transformer les URLs d'images
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const transformedProduct = transformImageUrls(product, baseUrl);
    
    res.status(200).json({
      success: true,
      message: 'Produit mis à jour avec succès',
      data: transformedProduct
    });
    
  } catch (error) {
    console.error('Erreur lors de la mise à jour du produit:', error);
    res.status(400).json({
      success: false,
      message: 'Erreur lors de la mise à jour',
      error: error.message
    });
  }
};

// @desc    Supprimer un produit
// @route   DELETE /api/products/:id
// @access  Private/Admin
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Produit supprimé avec succès'
    });
    
  } catch (error) {
    console.error('Erreur lors de la suppression du produit:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur',
      error: error.message
    });
  }
};
// @desc    Récupérer les options de filtrage
// @route   GET /api/products/filter-options
// @access  Public
exports.getFilterOptions = async (req, res) => {
  try {
    // Récupérer les catégories distinctes
    const categories = await Product.distinct('category');
    
    // Récupérer les apparences distinctes
    const appearances = await Product.distinct('appearance');
    
    // Récupérer les résolutions distinctes
    const resolutions = await Product.distinct('resolution');
    
    // Récupérer les types de lentilles distincts
    const lensTypes = await Product.distinct('lensType');
    
    // Récupérer les niveaux de protection distincts
    const protectionLevels = await Product.distinct('protectionLevel');
    
    // Récupérer les types d'illuminateur distincts
    const illuminatorTypes = await Product.distinct('illuminatorType');
    
    // Récupérer les fonctions IA distinctes
    const aiFunctions = await Product.distinct('aiFunction');

    res.status(200).json({
      success: true,
      options: {
        categories: categories.filter(c => c), // Filtrer les valeurs nulles
        appearances: appearances.filter(a => a),
        resolutions: resolutions.filter(r => r),
        lensTypes: lensTypes.filter(l => l),
        protectionLevels: protectionLevels.filter(p => p),
        illuminatorTypes: illuminatorTypes.filter(i => i),
        aiFunctions: aiFunctions.filter(a => a && a.length > 0).flat() // Aplatir le tableau
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des options de filtrage:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
};

// @desc    Comparer plusieurs produits
// @route   GET /api/products/compare
// @access  Public
exports.compareProducts = async (req, res) => {
  try {
    const { ids } = req.query;
    
    if (!ids) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez fournir des IDs de produits'
      });
    }
    
    const productIds = ids.split(',').map(id => id.trim());
    
    if (productIds.length < 2 || productIds.length > 6) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez sélectionner entre 2 et 6 produits'
      });
    }
    
    const products = await Product.find({
      _id: { $in: productIds }
    }).select('-__v -createdBy -lastUpdatedBy -views -clicks -orders');
    
    // Transformer les URLs d'images
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const transformedProducts = transformProductsUrls(products, baseUrl);
    
    res.status(200).json({
      success: true,
      count: transformedProducts.length,
      data: transformedProducts
    });
    
  } catch (error) {
    console.error('Erreur lors de la comparaison des produits:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur',
      error: error.message
    });
  }
};

// @desc    Obtenir les produits similaires
// @route   GET /api/products/:id/similar
// @access  Public
exports.getSimilarProducts = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé'
      });
    }
    
    const similarProducts = await Product.find({
      _id: { $ne: product._id },
      $or: [
        { category: product.category },
        { appearance: product.appearance },
        { resolution: product.resolution },
        { tags: { $in: product.tags } }
      ]
    })
    .limit(4)
    .select('code name price mainImage category');
    
    // Transformer les URLs d'images
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const transformedProducts = transformProductsUrls(similarProducts, baseUrl);
    
    res.status(200).json({
      success: true,
      data: transformedProducts
    });
    
  } catch (error) {
    console.error('Erreur lors de la récupération des produits similaires:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur',
      error: error.message
    });
  }
};

// @desc    Obtenir les produits en vedette
// @route   GET /api/products/featured
// @access  Public
exports.getFeaturedProducts = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 8;
    
    const products = await Product.find({
      isFeatured: true,
      inStock: true
    })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('code name price discountPrice mainImage shortDescription');
    
    // Transformer les URLs d'images
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const transformedProducts = transformProductsUrls(products, baseUrl);
    
    res.status(200).json({
      success: true,
      count: transformedProducts.length,
      data: transformedProducts
    });
    
  } catch (error) {
    console.error('Erreur lors de la récupération des produits en vedette:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur',
      error: error.message
    });
  }
};

// @desc    Obtenir les nouveautés
// @route   GET /api/products/new
// @access  Public
exports.getNewProducts = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 6;
    const days = parseInt(req.query.days) || 30;
    
    const dateThreshold = new Date();
    dateThreshold.setDate(dateThreshold.getDate() - days);
    
    const products = await Product.find({
      isNew: true,
      createdAt: { $gte: dateThreshold },
      inStock: true
    })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('code name price mainImage category');
    
    // Transformer les URLs d'images
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const transformedProducts = transformProductsUrls(products, baseUrl);
    
    res.status(200).json({
      success: true,
      count: transformedProducts.length,
      data: transformedProducts
    });
    
  } catch (error) {
    console.error('Erreur lors de la récupération des nouveautés:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur',
      error: error.message
    });
  }
};