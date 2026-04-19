const express = require('express');
const router = express.Router();
const { auth, adminAuth } = require('../middleware/auth');
const Order = require('../models/Order');

// ==================== ROUTES PUBLIQUES ====================

/**
 * GET /api/orders/my-orders
 * Test route publique
 */
/**
 * GET /api/orders/my-orders
 * Récupérer les commandes de l'utilisateur connecté
 * ⚠️  Doit être AVANT /admin/orders pour ne pas être intercepté
 */
router.get('/my-orders', auth, async (req, res) => {
  try {
    console.log('📦 Récupération des commandes pour l\'utilisateur:', req.user._id);
    
    const {
      page = 1,
      limit = 10,
      status,
      startDate,
      endDate
    } = req.query;

    const query = { user: req.user._id };

    // Filtre par statut
    if (status) {
      query.status = status;
    }

    // Filtre par date
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        query.createdAt.$lte = new Date(endDate);
      }
    }

    console.log('🔍 Query:', JSON.stringify(query, null, 2));

    // Récupérer les commandes
    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit))
      .select('-__v'); // Exclure __v

    const total = await Order.countDocuments(query);

    const response = {
      success: true,
      orders: orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: total,
        pages: Math.ceil(total / parseInt(limit))
      }
    };

    console.log(`✅ ${orders.length} commandes trouvées sur ${total} total`);
    
    res.status(200).json(response);

  } catch (error) {
    console.error("❌ Erreur récupération commandes utilisateur:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});
/**
 * GET /api/orders/:id
 * Récupérer les détails d'une commande spécifique (client uniquement)
 * ⚠️  Doit être APRÈS /my-orders et /admin pour ne pas créer de conflit
 */
router.get('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .select('-__v');

    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: "Commande non trouvée" 
      });
    }

    // Vérifier que la commande appartient bien à l'utilisateur
    if (order.user && order.user.toString() !== req.user._id.toString()) {
      // Si l'utilisateur n'est pas admin et que la commande ne lui appartient pas
      if (req.user.role !== 'admin') {
        return res.status(403).json({ 
          success: false, 
          message: "Accès non autorisé à cette commande" 
        });
      }
    }

    res.status(200).json({ 
      success: true, 
      order: order 
    });

  } catch (error) {
    console.error("❌ Erreur récupération commande:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});
/**
 * PUT /api/orders/:id/cancel
 * Annuler une commande (client uniquement - seulement si en attente)
 */
router.put('/:id/cancel', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: "Commande non trouvée" 
      });
    }

    // Vérifier que la commande appartient à l'utilisateur
    if (order.user && order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: "Accès non autorisé" 
      });
    }

    // Vérifier que la commande peut être annulée
    if (order.status !== 'pending') {
      return res.status(400).json({ 
        success: false, 
        message: "Seules les commandes en attente peuvent être annulées" 
      });
    }

    // Mettre à jour le statut
    order.status = 'cancelled';
    order.updatedAt = new Date();
    
    // Ajouter à l'historique
    if (!order.statusHistory) order.statusHistory = [];
    order.statusHistory.push({
      status: 'cancelled',
      date: new Date(),
      notes: 'Annulée par le client'
    });

    await order.save();

    res.status(200).json({ 
      success: true, 
      message: "Commande annulée avec succès",
      order: order
    });

  } catch (error) {
    console.error("❌ Erreur annulation commande:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});
/**
 * GET /api/orders/:id/invoice
 * Télécharger la facture PDF d'une commande
 */
router.get('/:id/invoice', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: "Commande non trouvée" 
      });
    }

    // Vérifier les droits d'accès
    if (order.user && order.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: "Accès non autorisé" 
      });
    }

    // Générer le PDF (simplifié - à implémenter avec une librairie comme pdfkit)
    // Pour l'instant, on retourne un JSON avec les données de la facture
    const invoiceData = {
      invoiceNumber: `INV-${order.orderNumber}`,
      date: order.createdAt,
      customer: order.customer,
      items: order.items,
      subtotal: order.subtotal,
      discount: order.discount,
      shippingCost: order.shippingCost,
      total: order.total,
      paymentMethod: order.payment.method,
      paymentStatus: order.payment.status
    };

    res.status(200).json({
      success: true,
      invoice: invoiceData
    });

  } catch (error) {
    console.error("❌ Erreur génération facture:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});
// ==================== AUTH GLOBALE ====================
// S'applique à toutes les routes définies après ce point
router.use(auth);

// ==================== ROUTES UTILISATEUR ====================

/**
 * POST /api/orders
 * Créer une nouvelle commande
 */
router.post('/', async (req, res) => {
  try {
    console.log("\n📦 === NOUVELLE COMMANDE ===");
    console.log("DATA REÇUE :", JSON.stringify(req.body, null, 2));
    console.log("USER :", req.user);

    const requiredFields = ['customer', 'items', 'shipping', 'payment', 'delivery', 'subtotal', 'total'];
    const missingFields = requiredFields.filter(field => !req.body[field]);

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Champs manquants : ${missingFields.join(', ')}`
      });
    }

    if (!Array.isArray(req.body.items) || req.body.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "La commande doit contenir au moins un produit"
      });
    }

    const validPaymentMethods = ['card', 'paypal', 'transfer'];
    const paymentMethod = req.body.payment?.method;

    if (!validPaymentMethods.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Méthode de paiement invalide"
      });
    }

    if (!req.body.shipping?.address || !req.body.shipping?.postalCode || !req.body.shipping?.city) {
      return res.status(400).json({
        success: false,
        message: "Adresse de livraison incomplète"
      });
    }

    const items = req.body.items.map(item => ({
      product: {
        _id: item.product?._id || item.productId || null,
        name: item.product?.name || item.name || "",
        price: parseFloat(item.product?.price || item.price || 0),
        promotionPrice: item.product?.promotionPrice ? parseFloat(item.product.promotionPrice) : null,
        image: item.product?.image || '/assets/products/default.jpg'
      },
      quantity: parseInt(item.quantity) || 1,
      price: parseFloat(item.price || item.product?.price || 0),
      selected: item.selected !== false
    }));

    const orderData = {
      orderNumber: req.body.orderNumber || Order.generateOrderNumber(),
      user: req.user?._id || null,
      customer: {
        firstName: req.body.customer.firstName,
        lastName: req.body.customer.lastName,
        email: req.body.customer.email,
        phone: req.body.customer.phone
      },
      items,
      shipping: {
        firstName: req.body.shipping.firstName || req.body.customer.firstName,
        lastName: req.body.shipping.lastName || req.body.customer.lastName,
        address: req.body.shipping.address,
        complement: req.body.shipping.complement || "",
        postalCode: req.body.shipping.postalCode,
        city: req.body.shipping.city,
        country: req.body.shipping.country || "FR",
        phone: req.body.shipping.phone || req.body.customer.phone,
        email: req.body.shipping.email || req.body.customer.email,
        method: req.body.shipping.method || "standard",
        instructions: req.body.shipping.instructions || ""
      },
      billing: {
        firstName: req.body.billing?.firstName || req.body.customer.firstName,
        lastName: req.body.billing?.lastName || req.body.customer.lastName,
        address: req.body.billing?.address || req.body.shipping.address,
        complement: req.body.billing?.complement || "",
        postalCode: req.body.billing?.postalCode || req.body.shipping.postalCode,
        city: req.body.billing?.city || req.body.shipping.city,
        country: req.body.billing?.country || "FR"
      },
      payment: {
        method: paymentMethod,
        status: req.body.payment?.status || "pending"
      },
      delivery: {
        method: req.body.delivery.method,
        cost: parseFloat(req.body.delivery.cost) || 0,
        status: req.body.delivery?.status || "pending"
      },
      promoCode: req.body.promoCode || null,
      notes: req.body.notes || "",
      subtotal: parseFloat(req.body.subtotal) || 0,
      discount: parseFloat(req.body.discount) || 0,
      shippingCost: parseFloat(req.body.shippingCost) || 0,
      total: parseFloat(req.body.total) || 0,
      status: req.body.status || "pending"
    };

    console.log("📝 Création commande :", {
      orderNumber: orderData.orderNumber,
      items: orderData.items.length,
      total: orderData.total
    });

    const order = new Order(orderData);
    const savedOrder = await order.save();

    console.log("✅ Commande enregistrée :", savedOrder._id);

    res.status(201).json({
      success: true,
      message: "Commande créée avec succès",
      order: savedOrder
    });

  } catch (error) {
    console.error("❌ ERREUR SERVEUR :", error);

    if (error.name === "ValidationError") {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ success: false, message: "Erreur validation", errors });
    }

    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== ROUTES ADMIN ====================
// ⚠️  ORDRE CRITIQUE : routes spécifiques AVANT routes avec paramètres (:id)

/**
 * GET /api/orders/admin/orders
 * Récupérer toutes les commandes (admin)
 */
router.get('/admin/orders', adminAuth, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      paymentStatus,
      startDate,
      endDate,
      search
    } = req.query;

    const query = {};

    if (status) query.status = status;
    if (paymentStatus) query['payment.status'] = paymentStatus;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    if (search) {
      query.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { 'customer.email': { $regex: search, $options: 'i' } },
        { 'customer.firstName': { $regex: search, $options: 'i' } },
        { 'customer.lastName': { $regex: search, $options: 'i' } }
      ];
    }

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit))
      .populate('user', 'email firstName lastName');

    const total = await Order.countDocuments(query);

    res.status(200).json({
      success: true,
      orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error("❌ Erreur récupération commandes:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/orders/admin/stats
 * Statistiques des commandes (admin)
 * ⚠️  DOIT être AVANT /admin/orders/:id sinon 'stats' est capturé comme un :id
 */
router.get('/admin/stats', adminAuth, async (req, res) => {
  try {
    const stats = await Order.aggregate([
      {
        $facet: {
          totalStats: [
            {
              $group: {
                _id: null,
                totalOrders: { $sum: 1 },
                totalRevenue: { $sum: "$total" },
                averageOrderValue: { $avg: "$total" },
                totalItems: { $sum: { $size: "$items" } }
              }
            }
          ],
          statusStats: [
            {
              $group: {
                _id: "$status",
                count: { $sum: 1 },
                revenue: { $sum: "$total" }
              }
            }
          ],
          monthlyStats: [
            {
              $group: {
                _id: {
                  year: { $year: "$createdAt" },
                  month: { $month: "$createdAt" }
                },
                count: { $sum: 1 },
                revenue: { $sum: "$total" }
              }
            },
            { $sort: { "_id.year": -1, "_id.month": -1 } },
            { $limit: 12 }
          ],
          paymentMethods: [
            {
              $group: {
                _id: "$payment.method",
                count: { $sum: 1 },
                revenue: { $sum: "$total" }
              }
            }
          ]
        }
      }
    ]);

    // $facet retourne des tableaux — extraire le premier élément de totalStats
    const raw = stats[0];
    const totalStats = raw.totalStats?.[0] || {};

    res.status(200).json({
      success: true,
      stats: {
        totalOrders: totalStats.totalOrders || 0,
        totalRevenue: totalStats.totalRevenue || 0,
        averageOrderValue: totalStats.averageOrderValue || 0,
        totalItems: totalStats.totalItems || 0,
        statusStats: raw.statusStats || [],
        monthlyStats: raw.monthlyStats || [],
        paymentMethods: raw.paymentMethods || []
      }
    });

  } catch (error) {
    console.error("❌ Erreur stats commandes:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/orders/admin/orders/:id
 * Récupérer une commande spécifique (admin)
 * ⚠️  Après /admin/stats pour éviter que 'stats' soit capturé comme :id
 */
router.get('/admin/orders/:id', adminAuth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user', 'email firstName lastName');

    if (!order) {
      return res.status(404).json({ success: false, message: "Commande non trouvée" });
    }

    res.status(200).json({ success: true, order });

  } catch (error) {
    console.error("❌ Erreur:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * PUT /api/orders/admin/orders/:id/status
 * Mettre à jour le statut d'une commande (admin)
 */
router.put('/admin/orders/:id/status', adminAuth, async (req, res) => {
  try {
    const { status, notes } = req.body;

    const validStatuses = ['pending', 'processing', 'confirmed', 'shipped', 'delivered', 'cancelled', 'refunded'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Statut invalide. Valeurs possibles: ${validStatuses.join(', ')}`
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: "Commande non trouvée" });
    }

    if (!order.statusHistory) order.statusHistory = [];

    order.statusHistory.push({
      status: order.status,
      date: order.updatedAt,
      notes: notes || `Statut changé vers ${status}`
    });

    order.status = status;

    if (status === 'delivered') {
      order.delivery.status = 'delivered';
      order.delivery.deliveredAt = new Date();
    }

    if (status === 'cancelled') {
      order.payment.status = 'cancelled';
    }

    order.updatedAt = new Date();
    await order.save();

    res.status(200).json({
      success: true,
      message: "Statut mis à jour avec succès",
      order
    });

  } catch (error) {
    console.error("❌ Erreur:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * PUT /api/orders/admin/orders/:id/payment
 * Mettre à jour le statut de paiement (admin)
 */
router.put('/admin/orders/:id/payment', adminAuth, async (req, res) => {
  try {
    const { paymentStatus, transactionId, notes } = req.body;

    const validPaymentStatuses = ['pending', 'processing', 'paid', 'failed', 'refunded', 'cancelled'];

    if (!validPaymentStatuses.includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: `Statut de paiement invalide. Valeurs possibles: ${validPaymentStatuses.join(', ')}`
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: "Commande non trouvée" });
    }

    order.payment.status = paymentStatus;

    if (transactionId) order.payment.transactionId = transactionId;

    if (paymentStatus === 'paid') order.payment.paidAt = new Date();

    if (notes) {
      if (!order.adminNotes) order.adminNotes = [];
      order.adminNotes.push({ note: notes, date: new Date(), adminId: req.user._id });
    }

    await order.save();

    res.status(200).json({
      success: true,
      message: "Statut de paiement mis à jour",
      order
    });

  } catch (error) {
    console.error("❌ Erreur:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * PUT /api/orders/admin/orders/:id/delivery
 * Mettre à jour les informations de livraison (admin)
 */
router.put('/admin/orders/:id/delivery', adminAuth, async (req, res) => {
  try {
    const { deliveryStatus, trackingNumber, carrier, notes } = req.body;

    const validDeliveryStatuses = ['pending', 'processing', 'shipped', 'delivered', 'failed'];

    if (deliveryStatus && !validDeliveryStatuses.includes(deliveryStatus)) {
      return res.status(400).json({
        success: false,
        message: `Statut de livraison invalide. Valeurs possibles: ${validDeliveryStatuses.join(', ')}`
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: "Commande non trouvée" });
    }

    if (deliveryStatus) order.delivery.status = deliveryStatus;
    if (trackingNumber) order.delivery.trackingNumber = trackingNumber;
    if (carrier) order.delivery.carrier = carrier;

    if (deliveryStatus === 'shipped' && !order.delivery.shippedAt) {
      order.delivery.shippedAt = new Date();
    }

    if (deliveryStatus === 'delivered' && !order.delivery.deliveredAt) {
      order.delivery.deliveredAt = new Date();
    }

    if (notes) {
      if (!order.adminNotes) order.adminNotes = [];
      order.adminNotes.push({ note: notes, date: new Date(), adminId: req.user._id });
    }

    await order.save();

    res.status(200).json({
      success: true,
      message: "Informations de livraison mises à jour",
      order
    });

  } catch (error) {
    console.error("❌ Erreur:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * DELETE /api/orders/admin/orders/:id
 * Supprimer une commande (admin — pending ou cancelled uniquement)
 */
router.delete('/admin/orders/:id', adminAuth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: "Commande non trouvée" });
    }

    if (!['pending', 'cancelled'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: "Seules les commandes en attente ou annulées peuvent être supprimées"
      });
    }

    await order.deleteOne();

    res.status(200).json({ success: true, message: "Commande supprimée avec succès" });

  } catch (error) {
    console.error("❌ Erreur:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;