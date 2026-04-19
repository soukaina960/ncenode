const buildProductFilters = (query) => {
  const filters = {};
  
  // Filtres de base
  if (query.category) filters.category = query.category;
  if (query.appearance) filters.appearance = query.appearance;
  if (query.resolution) filters.resolution = query.resolution;
  if (query.lensType) filters.lensType = query.lensType;
  if (query.protectionLevel) filters.protectionLevel = query.protectionLevel;
  if (query.illuminatorType) filters.illuminatorType = query.illuminatorType;
  
  // Filtres booléens
  if (query.wireless === 'true') filters.wirelessNetwork = true;
  if (query.wdr === 'true') filters.wdr = true;
  if (query.inStock === 'true') filters.inStock = true;
  
  // Filtre par fonctions AI
  if (query.aiFunctions) {
    const aiFunctions = query.aiFunctions.split(',');
    filters.aiFunction = { $all: aiFunctions };
  }
  
  // Recherche par texte
  if (query.search) {
    filters.$or = [
      { code: { $regex: query.search, $options: 'i' } },
      { name: { $regex: query.search, $options: 'i' } },
      { description: { $regex: query.search, $options: 'i' } }
    ];
  }
  
  // Filtre par prix
  if (query.minPrice || query.maxPrice) {
    filters.price = {};
    if (query.minPrice) filters.price.$gte = parseFloat(query.minPrice);
    if (query.maxPrice) filters.price.$lte = parseFloat(query.maxPrice);
  }
  
  return filters;
};

const buildSortOptions = (query) => {
  const sortBy = query.sortBy || 'createdAt';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;
  
  const sortOptions = {
    'price-asc': { price: 1 },
    'price-desc': { price: -1 },
    'name-asc': { name: 1 },
    'name-desc': { name: -1 },
    'newest': { createdAt: -1 },
    'popular': { 'salesCount': -1 }
  };
  
  return sortOptions[`${sortBy}-${query.sortOrder}`] || { createdAt: -1 };
};

module.exports = {
  buildProductFilters,
  buildSortOptions
};