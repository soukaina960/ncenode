// utils/imageUtils.js
const transformImageUrls = (product, baseUrl) => {
  const productObj = product.toObject ? product.toObject() : { ...product };
  
  // Transformer mainImage
  if (productObj.mainImage && productObj.mainImage.startsWith('/')) {
    productObj.mainImage = `${baseUrl}${productObj.mainImage}`;
  }
  
  // Transformer images array
  if (productObj.images && Array.isArray(productObj.images)) {
    productObj.images = productObj.images.map(img => {
      if (img && img.startsWith('/')) {
        return `${baseUrl}${img}`;
      }
      return img;
    });
  }
  
  return productObj;
};

const transformProductsUrls = (products, baseUrl) => {
  return products.map(product => transformImageUrls(product, baseUrl));
};

module.exports = {
  transformImageUrls,
  transformProductsUrls
};