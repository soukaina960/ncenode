const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    console.log('🔐 Auth Middleware - Checking token...');
    
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      console.log('❌ No token provided');
      return res.status(401).json({ 
        success: false, 
        message: 'Accès refusé. Token manquant.' 
      });
    }

    console.log('✅ Token found, verifying...');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('📦 Decoded token:', decoded);
    
    // Support both 'id' and '_id' fields in token
    const userId = decoded.id || decoded._id || decoded.userId;
    
    if (!userId) {
      console.log('❌ No user ID in token');
      return res.status(401).json({ 
        success: false, 
        message: 'Token invalide: ID utilisateur manquant.' 
      });
    }
    
    const user = await User.findById(userId).select('-password');
    
    if (!user) {
      console.log('❌ User not found:', userId);
      return res.status(401).json({ 
        success: false, 
        message: 'Token invalide: Utilisateur non trouvé.' 
      });
    }

    // Check if user is active (using your field name)
    if (user.estActif === false) {
      console.log('❌ User account disabled:', userId);
      return res.status(401).json({ 
        success: false, 
        message: 'Compte désactivé.' 
      });
    }

    console.log('✅ User authenticated:', user.email, 'Role:', user.role);
    req.user = {
      id: user._id,
      _id: user._id,
      email: user.email,
      role: user.role,
      nom: user.nom,
      prenom: user.prenom
    };
    next();
  } catch (error) {
    console.error('❌ Auth error:', error.message);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        success: false, 
        message: 'Token invalide. Veuillez vous reconnecter.' 
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        success: false, 
        message: 'Token expiré. Veuillez vous reconnecter.' 
      });
    }
    
    res.status(401).json({ 
      success: false, 
      message: 'Token invalide: ' + error.message
    });
  }
};

const adminAuth = async (req, res, next) => {
  try {
    await auth(req, res, () => {});
    
    if (req.user.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Accès refusé. Droits administrateur requis.' 
      });
    }
    
    next();
  } catch (error) {
    res.status(401).json({ 
      success: false, 
      message: 'Authentification requise.' 
    });
  }
};

module.exports = { auth, adminAuth };