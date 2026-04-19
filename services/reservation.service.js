const Reservation = require('../models/Reservation');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const { sendReservationConfirmation, sendReservationCancelled } = require('./email.service');
const mongoose = require('mongoose');

class ReservationService {
  
  // Créer une réservation avec transaction
  async createReservation(userId, items, notes = '') {
    // Démarrer une session MongoDB pour la transaction
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const productsData = [];
      let totalAmount = 0;
      const productUpdates = [];

      // Vérifier chaque produit
      for (const item of items) {
        const product = await Product.findById(item.productId).session(session);
        
        if (!product) {
          throw new AppError(`Produit ${item.productId} non trouvé`, 404);
        }

        if (!product.allowReservation) {
          throw new AppError(`Le produit ${product.name} n'est pas disponible à la réservation`, 400);
        }

        // Vérifier le stock disponible en tenant compte des réservations actuelles
        const availableStock = product.stockQuantity - product.reservedQuantity;
        
        if (availableStock < item.quantity) {
          throw new AppError(
            `Stock insuffisant pour ${product.name}. Disponible: ${availableStock}`, 
            400
          );
        }

        // Ajouter les informations du produit
        productsData.push({
          product: product._id,
          quantity: item.quantity,
          priceAtReservation: product.price,
          nameAtReservation: product.name,
          codeAtReservation: product.code
        });

        totalAmount += product.price * item.quantity;

        // Préparer la mise à jour du stock
        productUpdates.push({
          updateOne: {
            filter: { _id: product._id },
            update: { $inc: { reservedQuantity: item.quantity } }
          }
        });
      }

      // Calculer la date d'expiration (48h par défaut)
      const expirationDate = new Date();
      expirationDate.setHours(expirationDate.getHours() + 48);

      // Créer la réservation
      const [reservation] = await Reservation.create([{
        client: userId,
        products: productsData,
        totalAmount,
        expirationDate,
        notes,
        status: 'pending'
      }], { session });

      // Mettre à jour tous les produits en une seule opération
      if (productUpdates.length > 0) {
        await Product.bulkWrite(productUpdates, { session });
      }

      // Valider la transaction
      await session.commitTransaction();

      // Populer les données (hors transaction)
      const populatedReservation = await Reservation.findById(reservation._id)
        .populate('client', 'name email phone')
        .populate('products.product');

      // Envoyer email de confirmation (ne pas bloquer si échec)
      try {
        await sendReservationConfirmation(populatedReservation);
      } catch (emailError) {
        console.error('Erreur envoi email confirmation:', emailError);
        // Ne pas échouer la réservation si l'email échoue
      }

      return populatedReservation;
    } catch (error) {
      // Annuler la transaction en cas d'erreur
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  // Obtenir les réservations d'un client avec filtres avancés
  async getClientReservations(userId, filters = {}) {
    const { 
      status = 'all', 
      page = 1, 
      limit = 10,
      startDate,
      endDate,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = filters;

    const query = { client: userId };
    
    // Filtre par statut
    if (status && status !== 'all') {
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

    const skip = (page - 1) * limit;
    const sortOptions = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    // Vérifier d'abord les réservations expirées
    await this.checkExpiredReservations(userId);

    const [reservations, total] = await Promise.all([
      Reservation.find(query)
        .populate({
          path: 'products.product',
          select: 'name code mainImage price'
        })
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .lean(), // Utiliser lean() pour de meilleures performances
      Reservation.countDocuments(query)
    ]);

    // Ajouter des métadonnées à chaque réservation
    const enrichedReservations = reservations.map(reservation => ({
      ...reservation,
      isExpired: reservation.status === 'pending' && new Date() > new Date(reservation.expirationDate),
      timeRemaining: this.calculateTimeRemaining(reservation),
      totalItems: reservation.products.reduce((sum, item) => sum + item.quantity, 0)
    }));

    return {
      reservations: enrichedReservations,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      },
      summary: await this.getReservationSummary(userId)
    };
  }

  // Calculer le temps restant avant expiration
  calculateTimeRemaining(reservation) {
    if (reservation.status !== 'pending') return null;
    
    const now = new Date();
    const expiration = new Date(reservation.expirationDate);
    
    if (now > expiration) return null;
    
    const diffMs = expiration - now;
    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return {
      hours: diffHrs,
      minutes: diffMins,
      formatted: `${diffHrs}h ${diffMins}m`
    };
  }

  // Obtenir un résumé des réservations
  async getReservationSummary(userId) {
    const summary = await Reservation.aggregate([
      { $match: { client: mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' }
        }
      }
    ]);

    const result = {
      total: 0,
      pending: { count: 0, amount: 0 },
      confirmed: { count: 0, amount: 0 },
      cancelled: { count: 0, amount: 0 },
      expired: { count: 0, amount: 0 },
      completed: { count: 0, amount: 0 }
    };

    summary.forEach(item => {
      result[item._id] = {
        count: item.count,
        amount: item.totalAmount
      };
      result.total += item.count;
    });

    return result;
  }

  // Vérifier et mettre à jour les réservations expirées (optimisé)
  async checkExpiredReservations(userId) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const expiredReservations = await Reservation.find({
        client: userId,
        status: 'pending',
        expirationDate: { $lt: new Date() }
      }).session(session);

      if (expiredReservations.length === 0) {
        await session.commitTransaction();
        return;
      }

      const productUpdates = [];
      const reservationUpdates = [];

      for (const reservation of expiredReservations) {
        // Marquer la réservation comme expirée
        reservationUpdates.push({
          updateOne: {
            filter: { _id: reservation._id },
            update: { 
              $set: { 
                status: 'expired',
                cancelledAt: new Date(),
                cancellationReason: 'Expiration automatique'
              }
            }
          }
        });

        // Restaurer le stock pour chaque produit
        for (const item of reservation.products) {
          productUpdates.push({
            updateOne: {
              filter: { _id: item.product },
              update: { $inc: { reservedQuantity: -item.quantity } }
            }
          });
        }
      }

      // Exécuter toutes les mises à jour en une seule opération
      if (reservationUpdates.length > 0) {
        await Reservation.bulkWrite(reservationUpdates, { session });
      }
      
      if (productUpdates.length > 0) {
        await Product.bulkWrite(productUpdates, { session });
      }

      await session.commitTransaction();
      
      console.log(`${expiredReservations.length} réservation(s) expirée(s) automatiquement`);
    } catch (error) {
      await session.abortTransaction();
      console.error('Erreur lors de la vérification des expirations:', error);
    } finally {
      session.endSession();
    }
  }

  // Obtenir une réservation spécifique avec détails
  async getReservationById(reservationId, userId) {
    const reservation = await Reservation.findOne({
      _id: reservationId,
      client: userId
    })
    .populate({
      path: 'products.product',
      select: 'name code mainImage price description category'
    })
    .populate('client', 'name email phone address')
    .lean();

    if (!reservation) {
      throw new AppError('Réservation non trouvée', 404);
    }

    // Ajouter des métadonnées
    return {
      ...reservation,
      isExpired: reservation.status === 'pending' && new Date() > new Date(reservation.expirationDate),
      timeRemaining: this.calculateTimeRemaining(reservation),
      totalItems: reservation.products.reduce((sum, item) => sum + item.quantity, 0)
    };
  }

  // Annuler une réservation avec transaction
  async cancelReservation(reservationId, userId, reason = '') {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const reservation = await Reservation.findOne({
        _id: reservationId,
        client: userId,
        status: { $in: ['pending', 'confirmed'] }
      }).session(session);

      if (!reservation) {
        throw new AppError('Réservation non trouvée ou non annulable', 404);
      }

      // Restaurer le stock
      const productUpdates = [];
      for (const item of reservation.products) {
        const update = {
          updateOne: {
            filter: { _id: item.product },
            update: { $inc: { reservedQuantity: -item.quantity } }
          }
        };

        // Si la réservation était confirmée, restaurer aussi le stock principal
        if (reservation.status === 'confirmed') {
          update.updateOne.update.$inc.stockQuantity = item.quantity;
        }

        productUpdates.push(update);
      }

      if (productUpdates.length > 0) {
        await Product.bulkWrite(productUpdates, { session });
      }

      // Mettre à jour la réservation
      reservation.status = 'cancelled';
      reservation.cancelledAt = new Date();
      reservation.cancellationReason = reason;
      await reservation.save({ session });

      await session.commitTransaction();

      // Envoyer email d'annulation (ne pas bloquer)
      try {
        await sendReservationCancelled(reservation);
      } catch (emailError) {
        console.error('Erreur envoi email annulation:', emailError);
      }

      return reservation;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  // Confirmer une réservation avec transaction
  async confirmReservation(reservationId, userId, paymentMethod = 'card') {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const reservation = await Reservation.findOne({
        _id: reservationId,
        client: userId,
        status: 'pending'
      }).session(session);

      if (!reservation) {
        throw new AppError('Réservation non trouvée ou déjà confirmée', 404);
      }

      // Vérifier si la réservation n'est pas expirée
      if (new Date() > reservation.expirationDate) {
        reservation.status = 'expired';
        await reservation.save({ session });
        await session.commitTransaction();
        throw new AppError('Cette réservation a expiré', 400);
      }

      // Vérifier à nouveau le stock pour chaque produit
      for (const item of reservation.products) {
        const product = await Product.findById(item.product).session(session);
        
        if (!product) {
          throw new AppError(`Produit ${item.product} non trouvé`, 404);
        }

        const availableStock = product.stockQuantity - product.reservedQuantity;
        
        if (availableStock < item.quantity) {
          throw new AppError(
            `Stock insuffisant pour ${product.name}. Disponible: ${availableStock}`,
            400
          );
        }
      }

      // Réduire définitivement le stock
      const productUpdates = [];
      for (const item of reservation.products) {
        productUpdates.push({
          updateOne: {
            filter: { _id: item.product },
            update: { 
              $inc: { 
                stockQuantity: -item.quantity,
                reservedQuantity: -item.quantity 
              }
            }
          }
        });
      }

      if (productUpdates.length > 0) {
        await Product.bulkWrite(productUpdates, { session });
      }

      // Mettre à jour la réservation
      reservation.status = 'confirmed';
      reservation.confirmedAt = new Date();
      reservation.paymentStatus = 'paid';
      reservation.paymentMethod = paymentMethod;
      await reservation.save({ session });

      await session.commitTransaction();

      return reservation;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  // Obtenir le nombre de réservations en attente
  async getPendingReservationsCount(userId) {
    return await Reservation.countDocuments({
      client: userId,
      status: 'pending',
      expirationDate: { $gt: new Date() }
    });
  }

  // Statistiques avancées pour un client
  async getReservationStats(userId) {
    const stats = await Reservation.aggregate([
      { $match: { client: mongoose.Types.ObjectId(userId) } },
      {
        $facet: {
          byStatus: [
            {
              $group: {
                _id: '$status',
                count: { $sum: 1 },
                totalAmount: { $sum: '$totalAmount' },
                avgAmount: { $avg: '$totalAmount' }
              }
            }
          ],
          byMonth: [
            {
              $group: {
                _id: {
                  year: { $year: '$createdAt' },
                  month: { $month: '$createdAt' }
                },
                count: { $sum: 1 },
                totalAmount: { $sum: '$totalAmount' }
              }
            },
            { $sort: { '_id.year': -1, '_id.month': -1 } },
            { $limit: 12 }
          ],
          totals: [
            {
              $group: {
                _id: null,
                totalReservations: { $sum: 1 },
                totalSpent: { $sum: '$totalAmount' },
                avgReservationValue: { $avg: '$totalAmount' },
                maxReservationValue: { $max: '$totalAmount' },
                minReservationValue: { $min: '$totalAmount' }
              }
            }
          ]
        }
      }
    ]);

    return stats[0];
  }

  // Prolonger une réservation (admin seulement)
  async extendReservation(reservationId, hours = 24) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const reservation = await Reservation.findById(reservationId)
        .session(session);

      if (!reservation) {
        throw new AppError('Réservation non trouvée', 404);
      }

      if (reservation.status !== 'pending') {
        throw new AppError('Seules les réservations en attente peuvent être prolongées', 400);
      }

      const newExpirationDate = new Date(reservation.expirationDate);
      newExpirationDate.setHours(newExpirationDate.getHours() + hours);

      reservation.expirationDate = newExpirationDate;
      await reservation.save({ session });

      await session.commitTransaction();

      return reservation;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }
}

module.exports = new ReservationService();