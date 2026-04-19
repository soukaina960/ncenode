const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

// Charger variables d'environnement
dotenv.config();

// Initialisation express
const app = express();

// Middlewares de base
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));

// Connexion à MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("📦 MongoDB connecté"))
  .catch(err => console.error("❌ Erreur MongoDB:", err));

// IMPORTER LES ROUTES
const authRoutes = require('./routes/auth');
const contactRoutes = require('./routes/email');
const adminRoutes = require('./routes/admin');
const productRoutes = require('./routes/products');
const factureRoutes = require('./routes/factures');
const reservationRoutes = require('./routes/reservation');
const clientRoutes = require('./routes/clientRoutes');
const statsRoutes = require('./routes/statsRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const orderRoutes =require('./routes/orderRoutes');
console.log('✅ Routes chargées:');
console.log('   - /api/auth:', authRoutes ? 'OK' : 'ERREUR');
console.log('   - /api/products:', productRoutes ? 'OK' : 'ERREUR');
console.log('   - /api/factures:', factureRoutes ? 'OK' : 'ERREUR');
console.log('   - /api/uploads:', uploadRoutes ? 'OK' : 'ERREUR');
console.log('   - /api/orders:', orderRoutes ? 'OK' : 'ERREUR');
// ========== ROUTES API ==========
app.use('/api/auth', authRoutes);
app.use('/api/send-email', contactRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/products', productRoutes);
app.use('/api/factures', factureRoutes);
app.use('/api/clients', require('./routes/clients'));
app.use('/api/reservations', reservationRoutes);
app.use('/api/admin/clients', clientRoutes);
app.use('/api/admin/statistiques', statsRoutes);
app.use('/api/uploads', uploadRoutes);

// ========== FICHIERS STATIQUES ==========
app.use('/api/orders', orderRoutes);
// Servir les fichiers depuis différents dossiers possibles
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/uploads/products', express.static(path.join(__dirname, 'uploads/products'))); // AJOUTEZ CETTE LIGNE
app.use('/uploads/temp', express.static(path.join(__dirname, 'public/uploads/temp')));
app.use('/uploads/temp', express.static(path.join(__dirname, 'uploads/temp')));

// ========== ROUTE DE DÉBOGAGE POUR LES IMAGES ==========
app.get('/api/debug-image/:filename', (req, res) => {
  const filename = req.params.filename;
  
  const possiblePaths = [
    path.join(__dirname, 'public/uploads', filename),
    path.join(__dirname, 'uploads', filename),
    path.join(__dirname, 'public/uploads/temp', filename),
    path.join(__dirname, 'uploads/temp', filename),
    path.join(__dirname, 'public', filename),
    path.join(__dirname, filename)
  ];
  
  const results = possiblePaths.map(p => ({
    path: p,
    exists: fs.existsSync(p),
    type: p.includes('temp') ? 'temp' : 'permanent'
  }));
  
  const found = results.find(r => r.exists);
  
  // Créer les URLs suggérées
  const suggestedUrls = [];
  if (found) {
    const relativePath = found.path.replace(__dirname, '').replace(/\\/g, '/');
    suggestedUrls.push({
      url: relativePath,
      fullUrl: `${req.protocol}://${req.get('host')}${relativePath}`
    });
    
    // Ajouter aussi sans /temp si c'est dans temp
    if (found.path.includes('/temp/')) {
      const withoutTemp = relativePath.replace('/temp/', '/');
      suggestedUrls.push({
        url: withoutTemp,
        fullUrl: `http://localhost:5000${withoutTemp}`,
        note: 'Sans le dossier temp'
      });
    }
  }
  
  res.json({
    success: true,
    filename,
    search_results: results,
    found: found ? {
      path: found.path,
      exists: true
    } : null,
    suggestedUrls: suggestedUrls,
    message: found ? 
      `✅ Image trouvée! Utilisez: ${suggestedUrls[0].fullUrl}` :
      '❌ Image non trouvée dans aucun dossier'
  });
});
app.get('/api/m123',  (req, res) => {
 res.json({ ok: true, message: "SERVEUR ACTUEL" });
});
// ========== ROUTES DE TEST ==========
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: "🚀 Serveur fonctionnel",
    time: new Date().toISOString()
  });
});

app.get('/api/test-123', (req, res) => {
  res.json({ ok: true, message: "SERVEUR ACTUEL" });
});



// ========== MIDDLEWARE 404 ==========
app.use((req, res) => {
  console.log(`❌ Route non trouvée: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} non trouvée`
  });
});

// ========== GESTION DES ERREURS ==========
app.use((err, req, res, next) => {
  console.error('❌ Erreur:', err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Erreur serveur interne'
  });
});

// ========== DÉMARRAGE DU SERVEUR ==========
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🎉 Serveur démarré sur le port ${PORT}`);
  console.log(`🌍 Environnement: ${process.env.NODE_ENV || 'development'}`);
});