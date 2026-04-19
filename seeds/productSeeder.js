// seeds/productSeeder.js
const mongoose = require('mongoose');
const Product = require('../models/Product');
require('dotenv').config();

class ProductSeeder {
  constructor(options = {}) {
    this.options = {
      clearExisting: true,
      count: null, // null pour tous les produits
      categories: 'all',
      verbose: true,
      ...options
    };
  }

  async connect() {
    try {
      const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/dahua-shop';
      await mongoose.connect(mongoURI);
      console.log('✅ Connected to MongoDB');
      return true;
    } catch (error) {
      console.error('❌ MongoDB connection error:', error.message);
      return false;
    }
  }

  disconnect() {
    return mongoose.connection.close();
  }

  async clearCollection() {
    if (!this.options.clearExisting) {
      console.log('⚠️  Skipping collection clear');
      return;
    }
    
    try {
      const result = await Product.deleteMany({});
      console.log(`🧹 Cleared ${result.deletedCount} existing products`);
      return result.deletedCount;
    } catch (error) {
      console.error('❌ Error clearing collection:', error.message);
      throw error;
    }
  }

  getSampleProducts() {
    return [
      // ==============================================
      // CATÉGORIE 1: CAMÉRAS RÉSEAU FIXES (40 produits)
      // ==============================================
      
      // 1-10: CAMÉRAS TURRET/DÔME (10 produits)
      {
        code: "IPC-HDW5541T-ZE",
        name: "IPC-HDW5541T-ZE",
        description: "Caméra réseau dôme 5MP avec IA intégrée. Caractéristiques : Résolution 5MP (2688 × 1944), objectif varifocal motorisé 2.8-12mm, vision nocturne jusqu'à 30m avec IR, protection IP67, WDR 120dB, alimentation PoE, garantie 3 ans.",
        shortDescription: "Dôme 5MP AI PoE",
        price: 189.99,
        discountPrice: 169.99,
        inStock: true,
        stockQuantity: 45,
        category: "Network Cameras",
        subcategory: "Turret",
        images: [
          "/assets/products/turret/turret-1.jpg",
          "/assets/products/turret/turret-1-2.jpg",
          "/assets/products/turret/turret-1-3.jpg"
        ],
        brand: "Dahua Technology",
        model: "IPC-HDW5541T-ZE",
        appearance: "Turret",
        resolution: "5MP",
        lensType: "Varifocal",
        lensFocalLength: "2.8-12mm",
        protectionLevel: "IP67",
        wirelessNetwork: false,
        illuminationDistance: "30m",
        illuminatorType: "IR",
        nightVision: true,
        wdr: true,
        wdrType: "120dB True WDR",
        aiFunction: ["Face Detection", "Intrusion Detection", "Vehicle Detection"],
        powerSupply: "PoE",
        powerConsumption: "7W max",
        installationType: "Wall",
        mountType: "Universal Bracket",
        dimensions: "140 × 99.5 × 99.5 mm",
        weight: "650g",
        operatingTemperature: "-30°C ~ 60°C",
        storageTemperature: "-40°C ~ 70°C",
        certifications: ["CE", "FCC", "RoHS", "IP67"],
        warranty: "3 years",
        isFeatured: true,
        isNew: true,
        isBestSeller: true,
        tags: ["AI", "Dôme", "5MP", "WDR", "PoE", "Varifocal", "Smart"]
      },
      {
        code: "IPC-HDW3441T-ZAS",
        name: "IPC-HDW3441T-ZAS",
        description: "Caméra dôme 4MP avec éclairage hybride intelligent (IR + lumière blanche), audio bidirectionnel intégré. Parfait pour les applications de sécurité résidentielle et commerciale.",
        shortDescription: "Dôme 4MP Smart Hybrid Light",
        price: 219.99,
        inStock: true,
        stockQuantity: 32,
        category: "Network Cameras",
        subcategory: "Turret",
        images: [
          "/assets/products/default.jpg",
          "/assets/products/default.jpg"
        ],
        brand: "Dahua Technology",
        model: "IPC-HDW3441T-ZAS",
        appearance: "Turret",
        resolution: "4MP",
        lensType: "Varifocal",
        lensFocalLength: "2.8-12mm",
        protectionLevel: "IP67",
        wirelessNetwork: false,
        illuminationDistance: "40m",
        illuminatorType: "White Light",
        nightVision: true,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["Face Detection", "Intrusion Detection", "Audio Detection"],
        powerSupply: "PoE",
        powerConsumption: "8W max",
        installationType: "Wall",
        mountType: "Universal Bracket",
        dimensions: "135 × 98 × 98 mm",
        weight: "620g",
        operatingTemperature: "-30°C ~ 60°C",
        certifications: ["CE", "FCC", "RoHS", "IP67"],
        warranty: "3 years",
        isFeatured: true,
        isNew: false,
        isBestSeller: false,
        tags: ["Hybrid Light", "Audio", "4MP", "Smart", "Two-way Audio"]
      },
      {
        code: "IPC-HDW1230T-S",
        name: "IPC-HDW1230T-S",
        description: "Caméra dôme 2MP Starlight avec technologie de vision nocturne couleur à faible luminosité. Idéale pour les environnements faiblement éclairés.",
        shortDescription: "Dôme 2MP Starlight",
        price: 149.99,
        inStock: true,
        stockQuantity: 67,
        category: "Network Cameras",
        subcategory: "Turret",
        images: ["/assets/products/turret/turret-3.jpg"],
        brand: "Dahua Technology",
        model: "IPC-HDW1230T-S",
        appearance: "Turret",
        resolution: "2MP",
        lensType: "Fixed",
        lensFocalLength: "2.8mm",
        protectionLevel: "IP67",
        wirelessNetwork: false,
        illuminationDistance: "30m",
        illuminatorType: "Smart IR",
        nightVision: true,
        wdr: false,
        aiFunction: ["Intrusion Detection"],
        powerSupply: "PoE",
        powerConsumption: "5W max",
        installationType: "Wall",
        mountType: "Junction Box",
        dimensions: "132 × 95 × 95 mm",
        weight: "580g",
        operatingTemperature: "-30°C ~ 60°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "2 years",
        isFeatured: false,
        isNew: false,
        isBestSeller: false,
        tags: ["Starlight", "Low Light", "2MP", "Economique", "Entry Level"]
      },
      {
        code: "IPC-HDW5842T-ZE",
        name: "IPC-HDW5842T-ZE",
        description: "Caméra dôme 8MP Ultra 4K avec objectif motorisé 2.8-12mm. Offre une qualité d'image exceptionnelle pour les applications nécessitant une haute résolution.",
        shortDescription: "Dôme 8MP 4K Ultra",
        price: 289.99,
        discountPrice: 259.99,
        inStock: true,
        stockQuantity: 28,
        category: "Network Cameras",
        subcategory: "Turret",
        images: [
          "/assets/products/turret/turret-4.jpg",
          "/assets/products/turret/turret-4-2.jpg",
          "/assets/products/turret/turret-4-3.jpg"
        ],
        brand: "Dahua Technology",
        model: "IPC-HDW5842T-ZE",
        appearance: "Turret",
        resolution: "8MP",
        lensType: "Varifocal",
        lensFocalLength: "2.8-12mm",
        protectionLevel: "IP67",
        wirelessNetwork: false,
        illuminationDistance: "30m",
        illuminatorType: "IR",
        nightVision: true,
        wdr: true,
        wdrType: "140dB WDR",
        aiFunction: ["Face Detection", "Vehicle Detection", "Intrusion Detection"],
        powerSupply: "PoE+",
        powerConsumption: "12W max",
        installationType: "Wall",
        mountType: "Adjustable Bracket",
        dimensions: "145 × 105 × 105 mm",
        weight: "720g",
        operatingTemperature: "-30°C ~ 60°C",
        certifications: ["CE", "FCC", "RoHS", "IP67", "IK10"],
        warranty: "3 years",
        isFeatured: true,
        isNew: true,
        isBestSeller: false,
        tags: ["4K", "8MP", "Ultra HD", "Motorized", "High Resolution"]
      },
      {
        code: "IPC-HDW3849T-ZAS",
        name: "IPC-HDW3849T-ZAS",
        description: "Caméra dôme 8MP avec IA avancée et détection d'anomalies. Protection IK10 contre les vandalismes, idéale pour les environnements difficiles.",
        shortDescription: "Dôme 8MP AI Pro Vandal Proof",
        price: 329.99,
        inStock: false,
        stockQuantity: 0,
        category: "Network Cameras",
        subcategory: "Turret",
        images: ["/assets/products/turret/turret-5.jpg"],
        brand: "Dahua Technology",
        model: "IPC-HDW3849T-ZAS",
        appearance: "Turret",
        resolution: "8MP",
        lensType: "Varifocal",
        lensFocalLength: "2.7-13.5mm",
        protectionLevel: "IK10",
        wirelessNetwork: false,
        illuminationDistance: "50m",
        illuminatorType: "Smart IR",
        nightVision: true,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["Face Detection", "ANPR", "People Counting", "Heat Mapping"],
        powerSupply: "PoE+",
        powerConsumption: "15W max",
        installationType: "Ceiling",
        mountType: "Vandal-proof Bracket",
        dimensions: "150 × 110 × 110 mm",
        weight: "850g",
        operatingTemperature: "-30°C ~ 60°C",
        certifications: ["CE", "FCC", "RoHS", "IP67", "IK10"],
        warranty: "3 years",
        isFeatured: true,
        isNew: false,
        isBestSeller: false,
        tags: ["AI Pro", "ANPR", "8MP", "IK10", "Vandal Proof"]
      },

      // 11-20: CAMÉRAS BULLET (10 produits)
      {
        code: "IPC-HFW5442T-ZE",
        name: "IPC-HFW5442T-ZE",
        description: "Caméra bullet 4MP Starlight+ avec zoom motorisé 2.7-13.5mm et WDR 140dB. Performance exceptionnelle en faible lumière.",
        shortDescription: "Bullet 4MP Starlight+ Motorized",
        price: 239.99,
        discountPrice: 219.99,
        inStock: true,
        stockQuantity: 39,
        category: "Network Cameras",
        subcategory: "Bullet",
        images: [
          "/assets/products/bullet/bullet-1.jpg",
          "/assets/products/bullet/bullet-1-2.jpg"
        ],
        brand: "Dahua Technology",
        model: "IPC-HFW5442T-ZE",
        appearance: "Bullet",
        resolution: "4MP",
        lensType: "Motorized",
        lensFocalLength: "2.7-13.5mm",
        protectionLevel: "IP67",
        wirelessNetwork: false,
        illuminationDistance: "80m",
        illuminatorType: "IR",
        nightVision: true,
        wdr: true,
        wdrType: "140dB WDR",
        aiFunction: ["Face Detection", "Intrusion Detection", "Vehicle Detection"],
        powerSupply: "PoE",
        powerConsumption: "9W max",
        installationType: "Wall",
        mountType: "Adjustable Bracket",
        dimensions: "312 × 104 × 104 mm",
        weight: "950g",
        operatingTemperature: "-30°C ~ 60°C",
        certifications: ["CE", "FCC", "RoHS", "IP67"],
        warranty: "3 years",
        isFeatured: true,
        isNew: false,
        isBestSeller: true,
        tags: ["Starlight+", "Bullet", "4MP", "Motorized", "Long Range"]
      },
      {
        code: "IPC-HFW1239S-S-S2",
        name: "IPC-HFW1239S-S-S2",
        description: "Caméra bullet 2MP Smart Dual Light avec audio intégré. Éclairage intelligent qui passe automatiquement de l'IR à la lumière blanche.",
        shortDescription: "Bullet 2MP Smart Dual Light with Audio",
        price: 179.99,
        inStock: true,
        stockQuantity: 51,
        category: "Network Cameras",
        subcategory: "Bullet",
        images: ["/assets/products/bullet/bullet-2.jpg"],
        brand: "Dahua Technology",
        model: "IPC-HFW1239S-S-S2",
        appearance: "Bullet",
        resolution: "2MP",
        lensType: "Fixed",
        lensFocalLength: "2.8mm",
        protectionLevel: "IP67",
        wirelessNetwork: false,
        illuminationDistance: "30m",
        illuminatorType: "White Light",
        nightVision: true,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["Intrusion Detection", "Audio Detection"],
        powerSupply: "PoE",
        powerConsumption: "7W max",
        installationType: "Wall",
        mountType: "Standard Bracket",
        dimensions: "280 × 96 × 96 mm",
        weight: "680g",
        operatingTemperature: "-30°C ~ 60°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "2 years",
        isFeatured: false,
        isNew: true,
        isBestSeller: false,
        tags: ["Smart", "Dual Light", "Audio", "2MP", "Color Night Vision"]
      },
      {
        code: "IPC-HFW5842T-ZHE",
        name: "IPC-HFW5842T-ZHE",
        description: "Caméra bullet 8MP Extreme Weather avec chauffage intégré et laser longue portée. Conçue pour les environnements les plus difficiles.",
        shortDescription: "Bullet 8MP Extreme Weather with Heater",
        price: 389.99,
        inStock: true,
        stockQuantity: 18,
        category: "Network Cameras",
        subcategory: "Bullet",
        images: [
          "/assets/products/bullet/bullet-3.jpg",
          "/assets/products/bullet/bullet-3-2.jpg"
        ],
        brand: "Dahua Technology",
        model: "IPC-HFW5842T-ZHE",
        appearance: "Bullet",
        resolution: "8MP",
        lensType: "Varifocal",
        lensFocalLength: "5-50mm",
        protectionLevel: "IP68",
        wirelessNetwork: false,
        illuminationDistance: "100m",
        illuminatorType: "Laser",
        nightVision: true,
        wdr: true,
        wdrType: "150dB WDR",
        aiFunction: ["ANPR", "Face Detection", "Vehicle Detection"],
        powerSupply: "PoE+",
        powerConsumption: "18W max",
        installationType: "Pole",
        mountType: "Heavy Duty Bracket",
        dimensions: "380 × 120 × 120 mm",
        weight: "1500g",
        operatingTemperature: "-40°C ~ 70°C",
        certifications: ["CE", "FCC", "RoHS", "IP68", "IK10"],
        warranty: "3 years",
        isFeatured: true,
        isNew: false,
        isBestSeller: false,
        tags: ["Extreme Weather", "8MP", "Laser", "IP68", "Heater"]
      },
      {
        code: "IPC-HFW3449T-ZAS",
        name: "IPC-HFW3449T-ZAS",
        description: "Caméra bullet 4MP avec IA et détection de lignes virtuelles. Parfaite pour la surveillance de périmètre.",
        shortDescription: "Bullet 4MP AI with Virtual Line",
        price: 259.99,
        inStock: true,
        stockQuantity: 29,
        category: "Network Cameras",
        subcategory: "Bullet",
        images: ["/assets/products/bullet/bullet-4.jpg"],
        brand: "Dahua Technology",
        model: "IPC-HFW3449T-ZAS",
        appearance: "Bullet",
        resolution: "4MP",
        lensType: "Varifocal",
        lensFocalLength: "2.8-12mm",
        protectionLevel: "IP67",
        wirelessNetwork: false,
        illuminationDistance: "50m",
        illuminatorType: "Smart IR",
        nightVision: true,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["Virtual Line Detection", "Intrusion Detection", "People Counting"],
        powerSupply: "PoE",
        powerConsumption: "8W max",
        installationType: "Wall",
        mountType: "Adjustable Bracket",
        dimensions: "295 × 100 × 100 mm",
        weight: "750g",
        operatingTemperature: "-30°C ~ 60°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "3 years",
        isFeatured: false,
        isNew: true,
        isBestSeller: false,
        tags: ["AI", "Virtual Line", "4MP", "Smart IR", "Perimeter"]
      },
      {
        code: "IPC-HFW2231TP-ZS",
        name: "IPC-HFW2231TP-ZS",
        description: "Caméra bullet 2MP avec Smart H.265+ pour une compression vidéo optimisée. Solution économique pour les petites installations.",
        shortDescription: "Bullet 2MP Smart H.265+",
        price: 139.99,
        inStock: true,
        stockQuantity: 73,
        category: "Network Cameras",
        subcategory: "Bullet",
        images: ["/assets/products/bullet/bullet-5.jpg"],
        brand: "Dahua Technology",
        model: "IPC-HFW2231TP-ZS",
        appearance: "Bullet",
        resolution: "2MP",
        lensType: "Fixed",
        lensFocalLength: "4mm",
        protectionLevel: "IP66",
        wirelessNetwork: false,
        illuminationDistance: "40m",
        illuminatorType: "IR",
        nightVision: true,
        wdr: false,
        aiFunction: [],
        powerSupply: "DC12V",
        powerConsumption: "5W max",
        installationType: "Wall",
        mountType: "Simple Bracket",
        dimensions: "260 × 90 × 90 mm",
        weight: "550g",
        operatingTemperature: "-30°C ~ 60°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "2 years",
        isFeatured: false,
        isNew: false,
        isBestSeller: false,
        tags: ["H.265+", "Economique", "2MP", "Entry Level", "Budget"]
      },

      // 21-30: CAMÉRAS DOME MINI (10 produits)
      {
        code: "IPC-HDBW1230E-S",
        name: "IPC-HDBW1230E-S",
        description: "Caméra dôme mini 2MP discrète pour intérieur. Design compact et élégant pour les environnements résidentiels et commerciaux.",
        shortDescription: "Mini Dôme 2MP Indoor",
        price: 89.99,
        inStock: true,
        stockQuantity: 95,
        category: "Network Cameras",
        subcategory: "Dome Mini",
        images: ["/assets/products/mini/mini-1.jpg"],
        brand: "Dahua Technology",
        model: "IPC-HDBW1230E-S",
        appearance: "Dome",
        resolution: "2MP",
        lensType: "Fixed",
        lensFocalLength: "2.8mm",
        protectionLevel: "N/A",
        wirelessNetwork: false,
        illuminationDistance: "10m",
        illuminatorType: "IR",
        nightVision: true,
        wdr: false,
        aiFunction: [],
        powerSupply: "DC12V",
        powerConsumption: "4W max",
        installationType: "Ceiling",
        mountType: "Ceiling Mount",
        dimensions: "95 × 95 × 45 mm",
        weight: "280g",
        operatingTemperature: "-10°C ~ 45°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "2 years",
        isFeatured: false,
        isNew: false,
        isBestSeller: false,
        tags: ["Mini", "Indoor", "Discreet", "2MP", "Residential"]
      },
      {
        code: "IPC-HDBW3441E-ZAS",
        name: "IPC-HDBW3441E-ZAS",
        description: "Caméra dôme mini 4MP avec audio bidirectionnel et détection intelligente. Idéale pour les bureaux et les commerces.",
        shortDescription: "Mini Dôme 4MP with Audio",
        price: 149.99,
        inStock: true,
        stockQuantity: 42,
        category: "Network Cameras",
        subcategory: "Dome Mini",
        images: ["/assets/products/mini/mini-2.jpg"],
        brand: "Dahua Technology",
        model: "IPC-HDBW3441E-ZAS",
        appearance: "Dome",
        resolution: "4MP",
        lensType: "Varifocal",
        lensFocalLength: "2.8-12mm",
        protectionLevel: "N/A",
        wirelessNetwork: false,
        illuminationDistance: "15m",
        illuminatorType: "White Light",
        nightVision: true,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["Audio Detection", "Intrusion Detection"],
        powerSupply: "PoE",
        powerConsumption: "6W max",
        installationType: "Ceiling",
        mountType: "Ceiling Mount",
        dimensions: "100 × 100 × 50 mm",
        weight: "320g",
        operatingTemperature: "-10°C ~ 45°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "2 years",
        isFeatured: false,
        isNew: true,
        isBestSeller: false,
        tags: ["Mini", "Audio", "4MP", "Indoor", "Office"]
      },
      {
        code: "IPC-HDBW5842E-ZE",
        name: "IPC-HDBW5842E-ZE",
        description: "Caméra dôme mini 8MP 4K pour conférences et salles de réunion. Qualité d'image exceptionnelle pour la visioconférence.",
        shortDescription: "Mini Dôme 8MP 4K Conference",
        price: 229.99,
        inStock: true,
        stockQuantity: 26,
        category: "Network Cameras",
        subcategory: "Dome Mini",
        images: [
          "/assets/products/mini/mini-3.jpg",
          "/assets/products/mini/mini-3-2.jpg"
        ],
        brand: "Dahua Technology",
        model: "IPC-HDBW5842E-ZE",
        appearance: "Dome",
        resolution: "8MP",
        lensType: "Varifocal",
        lensFocalLength: "2.8-12mm",
        protectionLevel: "N/A",
        wirelessNetwork: false,
        illuminationDistance: "20m",
        illuminatorType: "No IR",
        nightVision: false,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["People Counting", "Crowd Detection"],
        powerSupply: "PoE",
        powerConsumption: "8W max",
        installationType: "Ceiling",
        mountType: "Ceiling Mount",
        dimensions: "105 × 105 × 55 mm",
        weight: "350g",
        operatingTemperature: "0°C ~ 40°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "2 years",
        isFeatured: true,
        isNew: false,
        isBestSeller: false,
        tags: ["4K", "Conference", "8MP", "Meeting Room", "Business"]
      },

      // 31-40: CAMÉRAS FISHEYE & 360° (10 produits)
      {
        code: "IPC-EBW81230",
        name: "IPC-EBW81230",
        description: "Caméra fisheye 12MP 360° avec dewarping intelligent. Couverture complète sans angles morts, parfaite pour les grands espaces.",
        shortDescription: "Fisheye 12MP 360° Panoramic",
        price: 499.99,
        inStock: true,
        stockQuantity: 14,
        category: "Network Cameras",
        subcategory: "Fisheye",
        images: [
          "/assets/products/fisheye/fisheye-1.jpg",
          "/assets/products/fisheye/fisheye-1-2.jpg"
        ],
        brand: "Dahua Technology",
        model: "IPC-EBW81230",
        appearance: "Dome",
        resolution: "12MP",
        lensType: "Fixed",
        lensFocalLength: "1.55mm",
        protectionLevel: "IP67",
        wirelessNetwork: false,
        illuminationDistance: "10m",
        illuminatorType: "IR",
        nightVision: true,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["People Counting", "Heat Mapping", "Crowd Detection"],
        powerSupply: "PoE+",
        powerConsumption: "15W max",
        installationType: "Ceiling",
        mountType: "Ceiling Mount",
        dimensions: "150 × 150 × 80 mm",
        weight: "850g",
        operatingTemperature: "-30°C ~ 60°C",
        certifications: ["CE", "FCC", "RoHS", "IP67"],
        warranty: "3 years",
        isFeatured: true,
        isNew: true,
        isBestSeller: false,
        tags: ["Fisheye", "360", "12MP", "Dewarping", "Panoramic"]
      },
      {
        code: "IPC-EWB81230-S2",
        name: "IPC-EWB81230-S2",
        description: "Caméra 360° 8MP avec suivi automatique et vue panoramique. Détection et suivi automatique des mouvements.",
        shortDescription: "360° 8MP Auto Tracking",
        price: 429.99,
        inStock: true,
        stockQuantity: 19,
        category: "Network Cameras",
        subcategory: "Fisheye",
        images: ["/assets/products/fisheye/fisheye-2.jpg"],
        brand: "Dahua Technology",
        model: "IPC-EWB81230-S2",
        appearance: "Dome",
        resolution: "8MP",
        lensType: "Fixed",
        lensFocalLength: "1.55mm",
        protectionLevel: "IP66",
        wirelessNetwork: false,
        illuminationDistance: "15m",
        illuminatorType: "IR",
        nightVision: true,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["Auto Tracking", "People Counting", "Intrusion Detection"],
        powerSupply: "PoE",
        powerConsumption: "12W max",
        installationType: "Ceiling",
        mountType: "Ceiling Mount",
        dimensions: "145 × 145 × 75 mm",
        weight: "780g",
        operatingTemperature: "-30°C ~ 60°C",
        certifications: ["CE", "FCC", "RoHS", "IP66"],
        warranty: "3 years",
        isFeatured: true,
        isNew: false,
        isBestSeller: false,
        tags: ["360", "Auto Tracking", "8MP", "Panoramic", "Smart Tracking"]
      },

      // ==============================================
      // CATÉGORIE 2: CAMÉRAS PTZ (20 produits)
      // ==============================================
      
      // 41-50: PTZ STANDARD (10 produits)
      {
        code: "SD6C4250U-HNI",
        name: "SD6C4250U-HNI",
        description: "PTZ 4MP 25x Starlight avec IR longue portée 200m. Zoom optique puissant et performance en faible lumière.",
        shortDescription: "PTZ 4MP 25x Starlight Long Range",
        price: 850.50,
        discountPrice: 799.99,
        inStock: true,
        stockQuantity: 12,
        category: "PTZ Cameras",
        subcategory: "PTZ Standard",
        images: [
          "/assets/products/ptz/ptz-1.jpg",
          "/assets/products/ptz/ptz-1-2.jpg",
          "/assets/products/ptz/ptz-1-3.jpg"
        ],
        brand: "Dahua Technology",
        model: "SD6C4250U-HNI",
        appearance: "PTZ",
        resolution: "4MP",
        lensType: "Motorized",
        lensFocalLength: "6.7-167.5mm",
        protectionLevel: "IP66",
        wirelessNetwork: false,
        illuminationDistance: "200m",
        illuminatorType: "IR",
        nightVision: true,
        wdr: true,
        wdrType: "140dB WDR",
        aiFunction: ["Auto Tracking", "Face Detection", "ANPR", "Intrusion Detection"],
        powerSupply: "PoE+",
        powerConsumption: "25W max",
        installationType: "Pole",
        mountType: "Heavy Duty Bracket",
        dimensions: "Φ292 × 387 mm",
        weight: "7500g",
        operatingTemperature: "-40°C ~ 70°C",
        certifications: ["CE", "FCC", "RoHS", "IP66", "IK10"],
        warranty: "3 years",
        isFeatured: true,
        isNew: false,
        isBestSeller: true,
        tags: ["PTZ", "25x", "Starlight", "4MP", "Long Range", "Professional"]
      },
      {
        code: "SD59230U-HNI",
        name: "SD59230U-HNI",
        description: "PTZ 2MP 23x avec zoom optique puissant et suivi 3D. Technologie de suivi avancée pour une surveillance précise.",
        shortDescription: "PTZ 2MP 23x with 3D Tracking",
        price: 699.99,
        inStock: true,
        stockQuantity: 9,
        category: "PTZ Cameras",
        subcategory: "PTZ Standard",
        images: ["/assets/products/ptz/ptz-2.jpg"],
        brand: "Dahua Technology",
        model: "SD59230U-HNI",
        appearance: "PTZ",
        resolution: "2MP",
        lensType: "Motorized",
        lensFocalLength: "5.5-126.5mm",
        protectionLevel: "IP66",
        wirelessNetwork: false,
        illuminationDistance: "150m",
        illuminatorType: "IR",
        nightVision: true,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["3D Tracking", "Auto Tracking", "Intrusion Detection", "Quick Zoom"],
        powerSupply: "PoE+",
        powerConsumption: "22W max",
        installationType: "Pole",
        mountType: "Standard Bracket",
        dimensions: "Φ280 × 375 mm",
        weight: "6800g",
        operatingTemperature: "-40°C ~ 70°C",
        certifications: ["CE", "FCC", "RoHS", "IP66"],
        warranty: "3 years",
        isFeatured: true,
        isNew: true,
        isBestSeller: false,
        tags: ["PTZ", "23x", "3D Tracking", "2MP", "Smart Tracking"]
      },
      {
        code: "SD8C845FG-HNF",
        name: "SD8C845FG-HNF",
        description: "PTZ 8MP 45x Ultra Starlight avec double capteur. Performance professionnelle pour les applications critiques.",
        shortDescription: "PTZ 8MP 45x Ultra Starlight Dual Sensor",
        price: 1899.99,
        inStock: true,
        stockQuantity: 5,
        category: "PTZ Cameras",
        subcategory: "PTZ Standard",
        images: [
          "/assets/products/ptz/ptz-3.jpg",
          "/assets/products/ptz/ptz-3-2.jpg"
        ],
        brand: "Dahua Technology",
        model: "SD8C845FG-HNF",
        appearance: "PTZ",
        resolution: "8MP",
        lensType: "Motorized",
        lensFocalLength: "8-360mm",
        protectionLevel: "IP67",
        wirelessNetwork: false,
        illuminationDistance: "500m",
        illuminatorType: "Laser",
        nightVision: true,
        wdr: true,
        wdrType: "150dB WDR",
        aiFunction: ["Auto Tracking", "ANPR", "Face Detection", "Vehicle Detection", "Long Distance Detection"],
        powerSupply: "AC24V",
        powerConsumption: "45W max",
        installationType: "Pole",
        mountType: "Professional Bracket",
        dimensions: "Φ350 × 450 mm",
        weight: "12500g",
        operatingTemperature: "-40°C ~ 70°C",
        certifications: ["CE", "FCC", "RoHS", "IP67", "IK10"],
        warranty: "3 years",
        isFeatured: true,
        isNew: false,
        isBestSeller: false,
        tags: ["PTZ", "45x", "8MP", "Laser", "Professional", "Enterprise"]
      },
      {
        code: "SD5A425XA-HNR",
        name: "SD5A425XA-HNR",
        description: "PTZ 4MP 25x avec IR et radar intégré pour détection longue distance. Détection jusqu'à 300m avec précision radar.",
        shortDescription: "PTZ 4MP 25x with Radar Detection",
        price: 1299.99,
        inStock: false,
        stockQuantity: 0,
        category: "PTZ Cameras",
        subcategory: "PTZ Standard",
        images: ["/assets/products/ptz/ptz-4.jpg"],
        brand: "Dahua Technology",
        model: "SD5A425XA-HNR",
        appearance: "PTZ",
        resolution: "4MP",
        lensType: "Motorized",
        lensFocalLength: "6.7-167.5mm",
        protectionLevel: "IP68",
        wirelessNetwork: false,
        illuminationDistance: "300m",
        illuminatorType: "IR",
        nightVision: true,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["Radar Detection", "Auto Tracking", "ANPR", "Long Distance Detection"],
        powerSupply: "PoE++",
        powerConsumption: "35W max",
        installationType: "Pole",
        mountType: "Radar Bracket",
        dimensions: "Φ320 × 420 mm",
        weight: "9500g",
        operatingTemperature: "-40°C ~ 70°C",
        certifications: ["CE", "FCC", "RoHS", "IP68", "IK10"],
        warranty: "3 years",
        isFeatured: true,
        isNew: true,
        isBestSeller: false,
        tags: ["PTZ", "Radar", "25x", "4MP", "Long Distance", "Military Grade"]
      },
      {
        code: "SD59225U-HNC",
        name: "SD59225U-HNC",
        description: "PTZ 2MP 25x compact avec performance optimale pour applications moyennes. Solution économique pour les PTZ.",
        shortDescription: "PTZ 2MP 25x Compact Economical",
        price: 549.99,
        inStock: true,
        stockQuantity: 21,
        category: "PTZ Cameras",
        subcategory: "PTZ Standard",
        images: ["/assets/products/ptz/ptz-5.jpg"],
        brand: "Dahua Technology",
        model: "SD59225U-HNC",
        appearance: "PTZ",
        resolution: "2MP",
        lensType: "Motorized",
        lensFocalLength: "5.5-137.5mm",
        protectionLevel: "IP66",
        wirelessNetwork: false,
        illuminationDistance: "100m",
        illuminatorType: "IR",
        nightVision: true,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["Auto Tracking", "Intrusion Detection"],
        powerSupply: "PoE",
        powerConsumption: "18W max",
        installationType: "Wall",
        mountType: "Compact Bracket",
        dimensions: "Φ260 × 350 mm",
        weight: "5200g",
        operatingTemperature: "-30°C ~ 60°C",
        certifications: ["CE", "FCC", "RoHS", "IP66"],
        warranty: "2 years",
        isFeatured: false,
        isNew: false,
        isBestSeller: false,
        tags: ["PTZ", "Compact", "25x", "2MP", "Economical", "Mid-range"]
      },

      // 51-60: PTZ SPEED DOME (10 produits)
      {
        code: "SD6C230U-HNI",
        name: "SD6C230U-HNI",
        description: "Speed Dome 2MP 30x avec rotation rapide 360° continue. Idéal pour la surveillance de grands espaces.",
        shortDescription: "Speed Dome 2MP 30x Fast Rotation",
        price: 689.99,
        inStock: true,
        stockQuantity: 15,
        category: "PTZ Cameras",
        subcategory: "Speed Dome",
        images: [
          "/assets/products/speeddome/speeddome-1.jpg",
          "/assets/products/speeddome/speeddome-1-2.jpg"
        ],
        brand: "Dahua Technology",
        model: "SD6C230U-HNI",
        appearance: "PTZ",
        resolution: "2MP",
        lensType: "Motorized",
        lensFocalLength: "5.5-165mm",
        protectionLevel: "IP66",
        wirelessNetwork: false,
        illuminationDistance: "150m",
        illuminatorType: "IR",
        nightVision: true,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["Auto Tracking", "Quick Zoom", "Intrusion Detection"],
        powerSupply: "PoE+",
        powerConsumption: "20W max",
        installationType: "Ceiling",
        mountType: "Ceiling Bracket",
        dimensions: "Φ240 × 340 mm",
        weight: "4800g",
        operatingTemperature: "-40°C ~ 70°C",
        certifications: ["CE", "FCC", "RoHS", "IP66"],
        warranty: "3 years",
        isFeatured: true,
        isNew: false,
        isBestSeller: false,
        tags: ["Speed Dome", "30x", "Fast Rotation", "2MP", "360°"]
      },
      {
        code: "SD8C840FG-HNF",
        name: "SD8C840FG-HNF",
        description: "Speed Dome 8MP 40x avec zoom ultra rapide et précision. Performance professionnelle pour les applications critiques.",
        shortDescription: "Speed Dome 8MP 40x Ultra Fast",
        price: 1599.99,
        inStock: true,
        stockQuantity: 7,
        category: "PTZ Cameras",
        subcategory: "Speed Dome",
        images: ["/assets/products/speeddome/speeddome-2.jpg"],
        brand: "Dahua Technology",
        model: "SD8C840FG-HNF",
        appearance: "PTZ",
        resolution: "8MP",
        lensType: "Motorized",
        lensFocalLength: "8-320mm",
        protectionLevel: "IP67",
        wirelessNetwork: false,
        illuminationDistance: "400m",
        illuminatorType: "Laser",
        nightVision: true,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["Quick Zoom", "Auto Tracking", "Target Lock", "ANPR"],
        powerSupply: "AC24V",
        powerConsumption: "40W max",
        installationType: "Ceiling",
        mountType: "Professional Ceiling Bracket",
        dimensions: "Φ280 × 380 mm",
        weight: "8500g",
        operatingTemperature: "-40°C ~ 70°C",
        certifications: ["CE", "FCC", "RoHS", "IP67", "IK10"],
        warranty: "3 years",
        isFeatured: true,
        isNew: true,
        isBestSeller: false,
        tags: ["Speed Dome", "40x", "8MP", "Fast Zoom", "Professional", "Laser"]
      },

      // ==============================================
      // CATÉGORIE 3: CAMÉRAS THERMIQUES (15 produits)
      // ==============================================
      
      // 61-70: THERMIQUES FIXES (10 produits)
      {
        code: "TIOC-CM-T384-IA",
        name: "TIOC-CM-T384-IA",
        description: "Caméra thermique 384×288 avec IA pour détection de température précise. Détection d'anomalies thermiques et alertes intelligentes.",
        shortDescription: "Thermal Camera 384×288 with AI Temperature Detection",
        price: 1499.99,
        inStock: true,
        stockQuantity: 8,
        category: "Thermal Cameras",
        subcategory: "Fixed Thermal",
        images: [
          "/assets/products/thermal/thermal-1.jpg",
          "/assets/products/thermal/thermal-1-2.jpg"
        ],
        brand: "Dahua Technology",
        model: "TIOC-CM-T384-IA",
        appearance: "Bullet",
        resolution: "Thermal",
        lensType: "Fixed",
        lensFocalLength: "13mm",
        protectionLevel: "IP67",
        wirelessNetwork: false,
        illuminationDistance: "N/A",
        illuminatorType: "No IR",
        nightVision: true,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["Temperature Detection", "Intrusion Detection", "Fire Detection", "Temperature Alarm"],
        powerSupply: "PoE",
        powerConsumption: "12W max",
        installationType: "Wall",
        mountType: "Thermal Bracket",
        dimensions: "200 × 100 × 100 mm",
        weight: "1200g",
        operatingTemperature: "-40°C ~ 70°C",
        certifications: ["CE", "FCC", "RoHS", "IP67"],
        warranty: "3 years",
        isFeatured: true,
        isNew: true,
        isBestSeller: false,
        tags: ["Thermal", "Temperature", "AI", "384×288", "Fire Detection"]
      },
      {
        code: "TIF-TPC-BF5421-T",
        name: "TIF-TPC-BF5421-T",
        description: "Caméra bi-spectre 5MP + thermique pour détection 24/7. Combinaison de vision visible et thermique pour une sécurité maximale.",
        shortDescription: "Dual Spectrum 5MP + Thermal 24/7 Detection",
        price: 2199.99,
        inStock: true,
        stockQuantity: 6,
        category: "Thermal Cameras",
        subcategory: "Dual Spectrum",
        images: [
          "/assets/products/thermal/thermal-2.jpg",
          "/assets/products/thermal/thermal-2-2.jpg"
        ],
        brand: "Dahua Technology",
        model: "TIF-TPC-BF5421-T",
        appearance: "Bullet",
        resolution: "5MP",
        lensType: "Fixed",
        lensFocalLength: "8mm",
        protectionLevel: "IP67",
        wirelessNetwork: false,
        illuminationDistance: "N/A",
        illuminatorType: "IR",
        nightVision: true,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["Temperature Alarm", "Fire Detection", "Intrusion Detection", "Temperature Screening"],
        powerSupply: "PoE",
        powerConsumption: "15W max",
        installationType: "Wall",
        mountType: "Dual Bracket",
        dimensions: "250 × 120 × 120 mm",
        weight: "1500g",
        operatingTemperature: "-40°C ~ 70°C",
        certifications: ["CE", "FCC", "RoHS", "IP67"],
        warranty: "3 years",
        isFeatured: true,
        isNew: false,
        isBestSeller: false,
        tags: ["Dual Spectrum", "Thermal", "5MP", "Fire Detection", "24/7"]
      },
      {
        code: "TIPC-HFW54T2M-AS",
        name: "TIPC-HFW54T2M-AS",
        description: "Caméra thermique compacte pour applications commerciales. Détection de température et comptage de personnes.",
        shortDescription: "Compact Thermal Camera for Commercial Use",
        price: 899.99,
        inStock: true,
        stockQuantity: 14,
        category: "Thermal Cameras",
        subcategory: "Fixed Thermal",
        images: ["/assets/products/thermal/thermal-3.jpg"],
        brand: "Dahua Technology",
        model: "TIPC-HFW54T2M-AS",
        appearance: "Bullet",
        resolution: "Thermal",
        lensType: "Fixed",
        lensFocalLength: "9mm",
        protectionLevel: "IP66",
        wirelessNetwork: false,
        illuminationDistance: "N/A",
        illuminatorType: "No IR",
        nightVision: true,
        wdr: false,
        aiFunction: ["People Counting", "Temperature Screening", "Intrusion Detection"],
        powerSupply: "PoE",
        powerConsumption: "10W max",
        installationType: "Wall",
        mountType: "Compact Bracket",
        dimensions: "180 × 90 × 90 mm",
        weight: "900g",
        operatingTemperature: "-30°C ~ 60°C",
        certifications: ["CE", "FCC", "RoHS", "IP66"],
        warranty: "2 years",
        isFeatured: false,
        isNew: true,
        isBestSeller: false,
        tags: ["Compact", "Thermal", "Commercial", "People Counting", "Temperature Screening"]
      },

      // 71-75: THERMIQUES PTZ (5 produits)
      {
        code: "TPC-SD8520T-HNF",
        name: "TPC-SD8520T-HNF",
        description: "PTZ thermique 640×512 avec zoom 20x et détection longue distance. Performance professionnelle pour les applications militaires et industrielles.",
        shortDescription: "PTZ Thermal 640×512 20x Long Distance",
        price: 4299.99,
        inStock: true,
        stockQuantity: 3,
        category: "Thermal Cameras",
        subcategory: "PTZ Thermal",
        images: [
          "/assets/products/thermal-ptz/thermal-ptz-1.jpg",
          "/assets/products/thermal-ptz/thermal-ptz-1-2.jpg"
        ],
        brand: "Dahua Technology",
        model: "TPC-SD8520T-HNF",
        appearance: "PTZ",
        resolution: "Thermal",
        lensType: "Motorized",
        lensFocalLength: "35-700mm",
        protectionLevel: "IP67",
        wirelessNetwork: false,
        illuminationDistance: "N/A",
        illuminatorType: "No IR",
        nightVision: true,
        wdr: true,
        wdrType: "Digital WDR",
        aiFunction: ["Long Distance Detection", "Fire Detection", "Intrusion Detection", "Temperature Detection"],
        powerSupply: "AC24V",
        powerConsumption: "50W max",
        installationType: "Pole",
        mountType: "Heavy Duty Bracket",
        dimensions: "Φ320 × 450 mm",
        weight: "11000g",
        operatingTemperature: "-40°C ~ 70°C",
        certifications: ["CE", "FCC", "RoHS", "IP67", "IK10"],
        warranty: "3 years",
        isFeatured: true,
        isNew: false,
        isBestSeller: false,
        tags: ["PTZ Thermal", "640×512", "20x", "Long Distance", "Professional", "Military"]
      },

      // ==============================================
      // CATÉGORIE 4: ENREGISTREURS (15 produits)
      // ==============================================
      
      // 76-85: NVR (Network Video Recorders) (10 produits)
      {
        code: "NVR5216-16P-4KS2E",
        name: "NVR5216-16P-4KS2E",
        description: "NVR 16 canaux avec 16 ports PoE intégrés, support 4K resolution, 2 disques durs. Solution complète pour les petites et moyennes installations.",
        shortDescription: "NVR 16CH 16PoE 4K 2HDD",
        price: 299.99,
        inStock: true,
        stockQuantity: 22,
        category: "Network Recorders",
        subcategory: "NVR",
        images: [
          "/assets/products/nvr/nvr-1.jpg",
          "/assets/products/nvr/nvr-1-2.jpg"
        ],
        brand: "Dahua Technology",
        model: "NVR5216-16P-4KS2E",
        resolution: "4K",
        powerSupply: "DC12V",
        powerConsumption: "30W max",
        installationType: "Desk",
        dimensions: "300 × 250 × 45 mm",
        weight: "2500g",
        operatingTemperature: "-10°C ~ 55°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "3 years",
        isFeatured: true,
        isNew: false,
        isBestSeller: true,
        tags: ["NVR", "16CH", "PoE", "4K", "2HDD", "Small Business"]
      },
      {
        code: "NVR5432-32P-4KS2",
        name: "NVR5432-32P-4KS2",
        description: "NVR 32 canaux avec 32 ports PoE, support caméras jusqu'à 12MP, 2 disques durs. Parfait pour les installations moyennes.",
        shortDescription: "NVR 32CH 32PoE 12MP 2HDD",
        price: 489.99,
        inStock: true,
        stockQuantity: 18,
        category: "Network Recorders",
        subcategory: "NVR",
        images: ["/assets/products/nvr/nvr-2.jpg"],
        brand: "Dahua Technology",
        model: "NVR5432-32P-4KS2",
        resolution: "12MP",
        powerSupply: "DC12V",
        powerConsumption: "45W max",
        installationType: "Desk",
        dimensions: "350 × 300 × 45 mm",
        weight: "3200g",
        operatingTemperature: "-10°C ~ 55°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "3 years",
        isFeatured: true,
        isNew: true,
        isBestSeller: false,
        tags: ["NVR", "32CH", "PoE", "12MP", "Medium Business"]
      },
      {
        code: "NVR5832-32P-4KS2",
        name: "NVR5832-32P-4KS2",
        description: "NVR 32 canaux AI avec analyse intelligente embarquée. Reconnaissance faciale, ANPR et comptage de personnes intégrés.",
        shortDescription: "NVR 32CH AI with Face Recognition",
        price: 589.99,
        inStock: true,
        stockQuantity: 11,
        category: "Network Recorders",
        subcategory: "NVR",
        images: [
          "/assets/products/nvr/nvr-3.jpg",
          "/assets/products/nvr/nvr-3-2.jpg"
        ],
        brand: "Dahua Technology",
        model: "NVR5832-32P-4KS2",
        aiFunction: ["Face Recognition", "ANPR", "People Counting", "Intrusion Detection"],
        powerSupply: "DC12V",
        powerConsumption: "50W max",
        installationType: "Desk",
        dimensions: "350 × 300 × 45 mm",
        weight: "3300g",
        operatingTemperature: "-10°C ~ 55°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "3 years",
        isFeatured: true,
        isNew: true,
        isBestSeller: false,
        tags: ["NVR AI", "32CH", "Face Recognition", "ANPR", "Smart Analytics"]
      },
      {
        code: "NVR6864-64P-4KS2",
        name: "NVR6864-64P-4KS2",
        description: "NVR 64 canaux enterprise avec 64 ports PoE, 4 disques durs. Solution professionnelle pour les grandes installations.",
        shortDescription: "NVR 64CH Enterprise 4HDD",
        price: 999.99,
        inStock: false,
        stockQuantity: 0,
        category: "Network Recorders",
        subcategory: "NVR",
        images: ["/assets/products/nvr/nvr-4.jpg"],
        brand: "Dahua Technology",
        model: "NVR6864-64P-4KS2",
        powerSupply: "AC100-240V",
        powerConsumption: "80W max",
        installationType: "Desk",
        dimensions: "440 × 380 × 45 mm",
        weight: "4500g",
        operatingTemperature: "-10°C ~ 55°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "3 years",
        isFeatured: true,
        isNew: false,
        isBestSeller: false,
        tags: ["Enterprise", "64CH", "High Capacity", "4HDD", "Professional"]
      },
      {
        code: "NVR2108HS-8P-4KS2",
        name: "NVR2108HS-8P-4KS2",
        description: "NVR 8 canaux compact pour petites installations résidentielles ou petits commerces. Facile à installer et à utiliser.",
        shortDescription: "NVR 8CH Compact for Small Business",
        price: 159.99,
        inStock: true,
        stockQuantity: 35,
        category: "Network Recorders",
        subcategory: "NVR",
        images: ["/assets/products/nvr/nvr-5.jpg"],
        brand: "Dahua Technology",
        model: "NVR2108HS-8P-4KS2",
        powerSupply: "DC12V",
        powerConsumption: "20W max",
        installationType: "Desk",
        dimensions: "250 × 200 × 40 mm",
        weight: "1800g",
        operatingTemperature: "-10°C ~ 55°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "2 years",
        isFeatured: false,
        isNew: false,
        isBestSeller: false,
        tags: ["Compact", "8CH", "Small Business", "Economical", "Residential"]
      },

      // 86-90: DVR (Digital Video Recorders) (5 produits)
      {
        code: "XVR5116HS-16P-I2",
        name: "XVR5116HS-16P-I2",
        description: "DVR hybride 16 canaux supportant caméras IP et analogiques. Solution flexible pour la mise à niveau des systèmes existants.",
        shortDescription: "XVR 16CH Hybrid IP/Analog",
        price: 239.99,
        inStock: true,
        stockQuantity: 27,
        category: "Network Recorders",
        subcategory: "DVR",
        images: [
          "/assets/products/xvr/xvr-1.jpg",
          "/assets/products/xvr/xvr-1-2.jpg"
        ],
        brand: "Dahua Technology",
        model: "XVR5116HS-16P-I2",
        powerSupply: "DC12V",
        powerConsumption: "25W max",
        installationType: "Desk",
        dimensions: "300 × 250 × 45 mm",
        weight: "2200g",
        operatingTemperature: "-10°C ~ 55°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "3 years",
        isFeatured: true,
        isNew: true,
        isBestSeller: false,
        tags: ["XVR", "Hybrid", "16CH", "IP/Analog", "Upgrade Solution"]
      },

      // ==============================================
      // CATÉGORIE 5: ACCESSOIRES (10 produits)
      // ==============================================
      
      // 91-95: ALIMENTATIONS & ACCESSOIRES (5 produits)
      {
        code: "PSA-120W-12V",
        name: "PSA-120W-12V",
        description: "Alimentation secteur 120W 12V avec protection contre les surtensions. Compatible avec la plupart des caméras et NVR Dahua.",
        shortDescription: "Power Supply 120W 12V with Protection",
        price: 29.99,
        inStock: true,
        stockQuantity: 89,
        category: "Accessories",
        subcategory: "Power Supply",
        images: ["/assets/products/power/power-1.jpg"],
        brand: "Dahua Technology",
        model: "PSA-120W-12V",
        powerSupply: "AC100-240V",
        powerConsumption: "N/A",
        installationType: "Wall",
        dimensions: "150 × 80 × 40 mm",
        weight: "500g",
        operatingTemperature: "-10°C ~ 40°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "2 years",
        isFeatured: false,
        isNew: false,
        isBestSeller: false,
        tags: ["Power Supply", "12V", "120W", "Accessory", "Adapter"]
      },
      {
        code: "PFA121",
        name: "PFA121",
        description: "Support mural universel en aluminium pour caméras dôme et bullet. Installation facile et ajustable.",
        shortDescription: "Universal Wall Mount Bracket",
        price: 12.99,
        inStock: true,
        stockQuantity: 156,
        category: "Accessories",
        subcategory: "Mounts",
        images: ["/assets/products/mount/mount-1.jpg"],
        brand: "Dahua Technology",
        model: "PFA121",
        installationType: "Wall",
        dimensions: "N/A",
        weight: "150g",
        operatingTemperature: "N/A",
        certifications: ["RoHS"],
        warranty: "1 year",
        isFeatured: false,
        isNew: false,
        isBestSeller: false,
        tags: ["Mount", "Wall", "Universal", "Bracket", "Installation"]
      },
      {
        code: "PFA130-E",
        name: "PFA130-E",
        description: "Support plafond inclinable pour caméras dôme. Permet un ajustement précis de l'angle de vue.",
        shortDescription: "Adjustable Ceiling Mount for Dome Cameras",
        price: 15.99,
        inStock: true,
        stockQuantity: 103,
        category: "Accessories",
        subcategory: "Mounts",
        images: ["/assets/products/mount/mount-2.jpg"],
        brand: "Dahua Technology",
        model: "PFA130-E",
        installationType: "Ceiling",
        dimensions: "N/A",
        weight: "180g",
        operatingTemperature: "N/A",
        certifications: ["RoHS"],
        warranty: "1 year",
        isFeatured: false,
        isNew: true,
        isBestSeller: false,
        tags: ["Mount", "Ceiling", "Adjustable", "Dome", "Tilt"]
      },
      {
        code: "SP-2008P-E",
        name: "SP-2008P-E",
        description: "Switch PoE 8 ports 10/100 avec 4 ports PoE+. Parfait pour les petites installations réseau.",
        shortDescription: "PoE Switch 8 Ports with 4 PoE+",
        price: 79.99,
        inStock: true,
        stockQuantity: 42,
        category: "Accessories",
        subcategory: "Network",
        images: [
          "/assets/products/switch/switch-1.jpg",
          "/assets/products/switch/switch-1-2.jpg"
        ],
        brand: "Dahua Technology",
        model: "SP-2008P-E",
        wirelessNetwork: false,
        powerSupply: "AC100-240V",
        powerConsumption: "15W max",
        installationType: "Desk",
        dimensions: "200 × 120 × 30 mm",
        weight: "600g",
        operatingTemperature: "0°C ~ 40°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "2 years",
        isFeatured: false,
        isNew: true,
        isBestSeller: false,
        tags: ["Switch", "PoE", "8 Ports", "Network", "Power over Ethernet"]
      },
      {
        code: "HDD-4TB-SURV",
        name: "HDD-4TB-SURV",
        description: "Disque dur surveillance 4TB conçu pour les enregistreurs NVR/DVR. Fiabilité optimale pour l'enregistrement 24/7.",
        shortDescription: "Surveillance HDD 4TB for NVR/DVR",
        price: 129.99,
        inStock: true,
        stockQuantity: 58,
        category: "Accessories",
        subcategory: "Storage",
        images: ["/assets/products/hdd/hdd-1.jpg"],
        brand: "Western Digital",
        model: "WD Purple 4TB",
        installationType: "Internal",
        dimensions: "101.6 × 147 × 26.1 mm",
        weight: "450g",
        operatingTemperature: "0°C ~ 65°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "3 years",
        isFeatured: true,
        isNew: false,
        isBestSeller: false,
        tags: ["HDD", "4TB", "Surveillance", "Storage", "Western Digital"]
      },

      // 96-100: CÂBLES & CONNECTEURS (5 produits)
      {
        code: "CAT6-30M",
        name: "CAT6-30M",
        description: "Câble réseau CAT6 30m blindé avec connecteurs RJ45 dorés. Haute performance pour les installations PoE.",
        shortDescription: "CAT6 Cable 30m Shielded",
        price: 18.99,
        inStock: true,
        stockQuantity: 234,
        category: "Accessories",
        subcategory: "Cables",
        images: ["/assets/products/cable/cable-1.jpg"],
        brand: "Dahua Technology",
        model: "CAT6-30M",
        installationType: "N/A",
        dimensions: "N/A",
        weight: "800g",
        operatingTemperature: "-20°C ~ 60°C",
        certifications: ["CE", "RoHS"],
        warranty: "1 year",
        isFeatured: false,
        isNew: false,
        isBestSeller: false,
        tags: ["Cable", "CAT6", "30m", "Network", "PoE", "Shielded"]
      },
      {
        code: "POE-INJ-30W",
        name: "POE-INJ-30W",
        description: "Injecteur PoE 30W pour alimenter les caméras sans port PoE intégré. Compatible 802.3af/at.",
        shortDescription: "PoE Injector 30W 802.3af/at",
        price: 24.99,
        inStock: true,
        stockQuantity: 67,
        category: "Accessories",
        subcategory: "Power Supply",
        images: ["/assets/products/poe-inj/poe-inj-1.jpg"],
        brand: "Dahua Technology",
        model: "POE-INJ-30W",
        powerSupply: "AC100-240V",
        powerConsumption: "N/A",
        installationType: "Wall",
        dimensions: "100 × 60 × 30 mm",
        weight: "200g",
        operatingTemperature: "0°C ~ 40°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "2 years",
        isFeatured: false,
        isNew: true,
        isBestSeller: false,
        tags: ["PoE Injector", "30W", "Power", "Adapter", "802.3af"]
      },
      {
        code: "WDB-100M",
        name: "WDB-100M",
        description: "Boîtier étanche IP66 pour connexions extérieures. Protège les connexions électriques et réseau des intempéries.",
        shortDescription: "Waterproof Junction Box IP66",
        price: 8.99,
        inStock: true,
        stockQuantity: 189,
        category: "Accessories",
        subcategory: "Enclosures",
        images: ["/assets/products/enclosure/enclosure-1.jpg"],
        brand: "Dahua Technology",
        model: "WDB-100M",
        protectionLevel: "IP66",
        installationType: "Wall",
        dimensions: "120 × 90 × 50 mm",
        weight: "180g",
        operatingTemperature: "-40°C ~ 85°C",
        certifications: ["IP66", "RoHS"],
        warranty: "1 year",
        isFeatured: false,
        isNew: false,
        isBestSeller: false,
        tags: ["Enclosure", "Waterproof", "Junction Box", "Outdoor", "IP66"]
      },
      {
        code: "ANT-WIFI-5DBI",
        name: "ANT-WIFI-5DBI",
        description: "Antenne WiFi omnidirectionnelle 5dBi pour caméras sans fil. Améliore la portée et la stabilité du signal.",
        shortDescription: "WiFi Antenna 5dBi Omnidirectional",
        price: 14.99,
        inStock: true,
        stockQuantity: 92,
        category: "Accessories",
        subcategory: "Wireless",
        images: ["/assets/products/antenna/antenna-1.jpg"],
        brand: "Dahua Technology",
        model: "ANT-WIFI-5DBI",
        wirelessNetwork: true,
        installationType: "Wall",
        dimensions: "200 × 30 × 30 mm",
        weight: "100g",
        operatingTemperature: "-40°C ~ 70°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "1 year",
        isFeatured: false,
        isNew: true,
        isBestSeller: false,
        tags: ["Antenna", "WiFi", "5dBi", "Wireless", "Omnidirectional"]
      },
      {
        code: "UPS-600VA",
        name: "UPS-600VA",
        description: "Onduleur 600VA avec protection contre les coupures de courant. Garantit la continuité de fonctionnement du système de surveillance.",
        shortDescription: "UPS 600VA Backup Power Supply",
        price: 89.99,
        inStock: true,
        stockQuantity: 31,
        category: "Accessories",
        subcategory: "Power Supply",
        images: [
          "/assets/products/ups/ups-1.jpg",
          "/assets/products/ups/ups-1-2.jpg"
        ],
        brand: "Dahua Technology",
        model: "UPS-600VA",
        powerSupply: "AC100-240V",
        powerConsumption: "N/A",
        installationType: "Desk",
        dimensions: "200 × 150 × 100 mm",
        weight: "2500g",
        operatingTemperature: "0°C ~ 40°C",
        certifications: ["CE", "FCC", "RoHS"],
        warranty: "2 years",
        isFeatured: true,
        isNew: false,
        isBestSeller: false,
        tags: ["UPS", "Backup Power", "600VA", "Protection", "Battery Backup"]
      }
    ];
  }

  filterProducts(products) {
    let filteredProducts = products;
    
    // Filtrer par catégorie
    if (this.options.categories !== 'all') {
      filteredProducts = filteredProducts.filter(p => 
        this.options.categories.includes(p.category)
      );
    }
    
    // Limiter le nombre de produits
    if (this.options.count && this.options.count > 0) {
      filteredProducts = filteredProducts.slice(0, this.options.count);
    }
    
    return filteredProducts;
  }

  async insertProducts(products) {
    try {
      const result = await Product.insertMany(products, { ordered: false });
      console.log(`✅ Inserted ${result.length} products`);
      return result;
    } catch (error) {
      console.error('❌ Error inserting products:', error.message);
      
      // Si certaines insertions ont réussi, afficher le nombre
      if (error.writeErrors) {
        const successfulInserts = error.result?.nInserted || 0;
        console.log(`⚠️  Partially inserted: ${successfulInserts} products`);
      }
      
      throw error;
    }
  }

  async getStatistics() {
    try {
      const stats = await Product.aggregate([
        {
          $group: {
            _id: '$category',
            count: { $sum: 1 },
            totalStock: { $sum: '$stockQuantity' },
            avgPrice: { $avg: '$price' },
            totalValue: { $sum: { $multiply: ['$price', '$stockQuantity'] } }
          }
        },
        { $sort: { count: -1 } }
      ]);

      console.log('\n📊 Statistics by category:');
      stats.forEach(stat => {
        console.log(`   ${stat._id}:`);
        console.log(`     Products: ${stat.count}`);
        console.log(`     Total stock: ${stat.totalStock} units`);
        console.log(`     Avg price: $${stat.avgPrice.toFixed(2)}`);
        console.log(`     Stock value: $${stat.totalValue.toFixed(2)}`);
      });

      // Statistiques globales
      const totalStats = await Product.aggregate([
        {
          $group: {
            _id: null,
            totalProducts: { $sum: 1 },
            totalStock: { $sum: '$stockQuantity' },
            featuredProducts: { $sum: { $cond: [{ $eq: ['$isFeatured', true] }, 1, 0] } },
            newProducts: { $sum: { $cond: [{ $eq: ['$isNew', true] }, 1, 0] } },
            bestSellers: { $sum: { $cond: [{ $eq: ['$isBestSeller', true] }, 1, 0] } }
          }
        }
      ]);

      if (totalStats.length > 0) {
        const stats = totalStats[0];
        console.log('\n📈 Global Statistics:');
        console.log(`   Total products: ${stats.totalProducts}`);
        console.log(`   Total stock: ${stats.totalStock} units`);
        console.log(`   Featured products: ${stats.featuredProducts}`);
        console.log(`   New products: ${stats.newProducts}`);
        console.log(`   Best sellers: ${stats.bestSellers}`);
      }

      return { categoryStats: stats, globalStats: totalStats[0] || {} };
    } catch (error) {
      console.error('❌ Error getting statistics:', error.message);
      return null;
    }
  }

  async run() {
    console.log('🚀 Starting product seeding...');
    
    if (!await this.connect()) {
      return false;
    }

    try {
      // Nettoyer la collection
      await this.clearCollection();
      
      // Obtenir et filtrer les produits
      const allProducts = this.getSampleProducts();
      const productsToInsert = this.filterProducts(allProducts);
      
      if (this.options.verbose) {
        console.log(`📦 Preparing ${productsToInsert.length} products for insertion`);
      }
      
      // Insérer les produits
      await this.insertProducts(productsToInsert);
      
      // Afficher les statistiques
      await this.getStatistics();
      
      console.log('\n✅ Database seeding completed successfully!');
      return true;
    } catch (error) {
      console.error('❌ Seeding failed:', error.message);
      return false;
    } finally {
      await this.disconnect();
    }
  }
}

// Fonction d'exécution principale
async function main() {
  const args = process.argv.slice(2);
  const options = {};
  
  // Parser les arguments de ligne de commande
  args.forEach(arg => {
    if (arg === '--no-clear') {
      options.clearExisting = false;
    } else if (arg.startsWith('--count=')) {
      options.count = parseInt(arg.split('=')[1]);
    } else if (arg.startsWith('--categories=')) {
      options.categories = arg.split('=')[1].split(',');
    } else if (arg === '--quiet') {
      options.verbose = false;
    }
  });
  
  const seeder = new ProductSeeder(options);
  const success = await seeder.run();
  
  process.exit(success ? 0 : 1);
}

// Exécuter si appelé directement
if (require.main === module) {
  main().catch(error => {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  });
}

module.exports = ProductSeeder;