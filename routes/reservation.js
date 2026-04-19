const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth'); // Changé de 'protect' à 'auth'
const { validateReservation } = require('../middleware/validation');
const reservationController = require('../controllers/reservation.controller');

// Toutes les routes nécessitent une authentification
router.use(auth); // Changé de 'protect' à 'auth'

// Routes de réservation
router.post('/', validateReservation, reservationController.createReservation);
router.get('/my-reservations', reservationController.getMyReservations);
router.get('/stats', reservationController.getReservationStats);
router.get('/pending-count', reservationController.getPendingCount);
router.get('/:id', reservationController.getReservation);
router.put('/:id/cancel', reservationController.cancelReservation);
router.put('/:id/confirm', reservationController.confirmReservation);

module.exports = router;