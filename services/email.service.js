const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }

  async sendReservationConfirmation(reservation) {
    const client = reservation.client;
    const products = reservation.products.map(p => ({
      name: p.nameAtReservation || p.product.name,
      quantity: p.quantity,
      price: p.priceAtReservation
    }));

    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: client.email,
      subject: `Confirmation de réservation #${reservation.reservationNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Confirmation de réservation</h2>
          
          <p>Bonjour ${client.name},</p>
          
          <p>Votre réservation a bien été enregistrée. Voici les détails :</p>
          
          <div style="background: #f9f9f9; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <p><strong>Numéro de réservation :</strong> ${reservation.reservationNumber}</p>
            <p><strong>Date de réservation :</strong> ${new Date(reservation.reservationDate).toLocaleDateString('fr-FR')}</p>
            <p><strong>Date d'expiration :</strong> ${new Date(reservation.expirationDate).toLocaleDateString('fr-FR')}</p>
          </div>
          
          <h3>Produits réservés :</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr style="background: #f0f0f0;">
                <th style="padding: 10px; text-align: left;">Produit</th>
                <th style="padding: 10px; text-align: center;">Quantité</th>
                <th style="padding: 10px; text-align: right;">Prix unitaire</th>
                <th style="padding: 10px; text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${products.map(p => `
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #ddd;">${p.name}</td>
                  <td style="padding: 10px; text-align: center; border-bottom: 1px solid #ddd;">${p.quantity}</td>
                  <td style="padding: 10px; text-align: right; border-bottom: 1px solid #ddd;">${p.price.toFixed(2)}DH</td>
                  <td style="padding: 10px; text-align: right; border-bottom: 1px solid #ddd;">${(p.price * p.quantity).toFixed(2)}DH</td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="3" style="padding: 10px; text-align: right; font-weight: bold;">Total :</td>
                <td style="padding: 10px; text-align: right; font-weight: bold; color: #27ae60;">
                  ${reservation.totalAmount.toFixed(2)}DH
                </td>
              </tr>
            </tfoot>
          </table>
          
          ${reservation.notes ? `
            <div style="margin: 20px 0; padding: 15px; background: #f0f0f0; border-left: 4px solid #3498db;">
              <p><strong>Notes :</strong> ${reservation.notes}</p>
            </div>
          ` : ''}
          
          <div style="margin: 30px 0; padding: 20px; background: #f8f9fa; border-radius: 5px;">
            <h4 style="color: #e74c3c; margin-top: 0;">Important :</h4>
            <p>Cette réservation expire le <strong>${new Date(reservation.expirationDate).toLocaleDateString('fr-FR')} à ${new Date(reservation.expirationDate).toLocaleTimeString('fr-FR')}</strong>.</p>
            <p>Pour finaliser votre achat, veuillez procéder au paiement avant cette date.</p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.FRONTEND_URL}/my-reservations" 
               style="background: #3498db; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold;">
              Voir mes réservations
            </a>
          </div>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          
          <p style="color: #999; font-size: 12px;">
            Cet email a été envoyé automatiquement, merci de ne pas y répondre.<br>
            © ${new Date().getFullYear()} Product Reservation. Tous droits réservés.
          </p>
        </div>
      `
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log('Email de confirmation envoyé à:', client.email);
    } catch (error) {
      console.error('Erreur envoi email:', error);
    }
  }

  async sendReservationCancelled(reservation) {
    const client = reservation.client;

    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: client.email,
      subject: `Annulation de réservation #${reservation.reservationNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Réservation annulée</h2>
          
          <p>Bonjour ${client.name},</p>
          
          <p>Votre réservation <strong>#${reservation.reservationNumber}</strong> a été annulée.</p>
          
          ${reservation.cancellationReason ? `
            <div style="background: #f9f9f9; padding: 15px; border-left: 4px solid #e74c3c; margin: 20px 0;">
              <p><strong>Raison :</strong> ${reservation.cancellationReason}</p>
            </div>
          ` : ''}
          
          <p>Si vous n'êtes pas à l'origine de cette annulation, veuillez nous contacter.</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.FRONTEND_URL}/contact" 
               style="background: #3498db; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold;">
              Nous contacter
            </a>
          </div>
        </div>
      `
    };

    try {
      await this.transporter.sendMail(mailOptions);
    } catch (error) {
      console.error('Erreur envoi email annulation:', error);
    }
  }
}

module.exports = new EmailService();