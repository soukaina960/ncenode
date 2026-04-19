const Reservation = require('../models/Reservation');
const reservationService = require('../services/reservation.service');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const mongoose = require('mongoose'); // AJOUTER CETTE LIGNE

exports.createReservation = catchAsync(async (req, res) => {
  const { items, notes } = req.body;
  const userId = req.user._id;

  const reservation = await reservationService.createReservation(userId, items, notes);

  res.status(201).json({
    success: true,
    data: reservation,
    message: 'Réservation créée avec succès'
  });
});

exports.getMyReservations = catchAsync(async (req, res) => {
  const userId = req.user._id;
  const { status = 'all', page = 1, limit = 10 } = req.query;

  const result = await reservationService.getClientReservations(
    userId, 
    status, 
    parseInt(page), 
    parseInt(limit)
  );

  // Ajouter le compteur de réservations en attente
  const pendingCount = await reservationService.getPendingReservationsCount(userId);

  res.json({
    success: true,
    data: result.reservations,
    pagination: result.pagination,
    pendingCount
  });
});

exports.getReservation = catchAsync(async (req, res) => {
  const { id } = req.params;
  const userId = req.user._id;

  const reservation = await reservationService.getReservationById(id, userId);

  res.json({
    success: true,
    data: reservation
  });
});

exports.cancelReservation = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  const userId = req.user._id;

  const reservation = await reservationService.cancelReservation(id, userId, reason);

  res.json({
    success: true,
    data: reservation,
    message: 'Réservation annulée avec succès'
  });
});

exports.confirmReservation = catchAsync(async (req, res) => {
  const { id } = req.params;
  const userId = req.user._id;

  const reservation = await reservationService.confirmReservation(id, userId);

  res.json({
    success: true,
    data: reservation,
    message: 'Réservation confirmée avec succès'
  });
});

exports.getReservationStats = catchAsync(async (req, res) => {
  const userId = req.user._id;

  // CORRECTION: Utilisation correcte de mongoose.Types.ObjectId
  const stats = await Reservation.aggregate([
    { $match: { client: new mongoose.Types.ObjectId(userId) } }, // AJOUT DE 'new'
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$totalAmount' }
      }
    }
  ]);

  const totalSpent = stats.reduce((acc, curr) => acc + curr.totalAmount, 0);
  const totalReservations = stats.reduce((acc, curr) => acc + curr.count, 0);

  res.json({
    success: true,
    data: {
      byStatus: stats,
      totalSpent,
      totalReservations
    }
  });
});

// AJOUTER CETTE FONCTION MANQUANTE
exports.getPendingCount = catchAsync(async (req, res) => {
  const userId = req.user._id;

  const count = await reservationService.getPendingReservationsCount(userId);

  res.json({
    success: true,
    data: { pendingCount: count }
  });
});