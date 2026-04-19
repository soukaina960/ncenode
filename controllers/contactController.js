const Contact = require('../models/Contact');
const { createTransporter } = require('../config/emailConfig');

const emailController = {
  async submitContact(req, res) {
    try {
      const { service, firstName, lastName, email, phone, message, projectType } = req.body;

      console.log('📨 Nouvelle demande de contact reçue:', { email, service, projectType });

      // Sauvegarde en base de données
      const newContact = new Contact({
        service,
        firstName,
        lastName,
        email,
        phone,
        message,
        projectType,
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent') || 'Inconnu'
      });

      await newContact.save();
      console.log('✅ Contact sauvegardé en base de données');

      // Configuration du transporteur email
      const transporter = createTransporter();

      // 1. Email à l'admin (NCE Energie)
      const adminEmail = {
        from: `"Site Web NCE Energie" <${process.env.EMAIL_USER}>`,
        to: process.env.EMAIL_USER,
        replyTo: email,
        subject: `🔔 Nouvelle demande: ${getServiceLabel(service)} - ${firstName} ${lastName}`,
        html: generateAdminEmail({ service, firstName, lastName, email, phone, message, projectType })
      };

      // 2. Email de confirmation au client
      const clientEmail = {
        from: `"NCE Energie" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: '✅ Confirmation de réception - NCE Energie',
        html: generateConfirmationEmail({ firstName, service, message })
      };

      // Envoi des emails
      await transporter.sendMail(adminEmail);
      console.log('✅ Email admin envoyé à:', process.env.EMAIL_USER);

      await transporter.sendMail(clientEmail);
      console.log('✅ Email de confirmation envoyé à:', email);

      res.status(200).json({
        success: true,
        message: 'Votre message a été envoyé avec succès. Nous vous recontacterons dans les plus brefs délais.'
      });

    } catch (error) {
      console.error('❌ Erreur envoi message:', error);
      
      // Erreur plus spécifique selon le type d'erreur
      let errorMessage = 'Erreur lors de l\'envoi du message. Veuillez réessayer.';
      
      if (error.code === 'EAUTH') {
        errorMessage = 'Erreur d\'authentification email. Veuillez contacter l\'administrateur.';
      } else if (error.code === 'ECONNECTION') {
        errorMessage = 'Erreur de connexion au service email. Veuillez réessayer plus tard.';
      }

      res.status(500).json({
        success: false,
        message: errorMessage
      });
    }
  }
};

// Fonctions utilitaires pour générer les emails
function generateAdminEmail(data) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { 
      font-family: 'Segoe UI', Arial, sans-serif; 
      line-height: 1.6; 
      color: #333; 
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      margin: 0;
      padding: 20px;
    }
    .container { 
      max-width: 700px; 
      margin: 0 auto; 
      background: white; 
      border-radius: 15px;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(0,0,0,0.1);
    }
    .header { 
      background: linear-gradient(135deg, #2c5aa0 0%, #1e3a8a 100%); 
      color: white; 
      padding: 30px; 
      text-align: center; 
    }
    .header h1 { 
      margin: 0; 
      font-size: 24px; 
      font-weight: 600;
    }
    .content { 
      padding: 30px; 
      background: #f8fafc;
    }
    .info-card {
      background: white;
      border-radius: 10px;
      padding: 25px;
      margin-bottom: 20px;
      border-left: 4px solid #2c5aa0;
      box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    }
    .field { 
      margin-bottom: 15px; 
      display: flex;
      align-items: flex-start;
    }
    .label { 
      font-weight: 600; 
      color: #2c5aa0; 
      min-width: 120px;
      font-size: 14px;
    }
    .value { 
      flex: 1;
      color: #4b5563;
      font-size: 14px;
    }
    .message-box { 
      background: #f1f5f9; 
      padding: 15px; 
      border-radius: 8px; 
      border-left: 4px solid #3b82f6;
      margin-top: 5px;
      white-space: pre-wrap;
      font-family: inherit;
    }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      background: #2c5aa0;
      color: white;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 500;
    }
    .footer {
      text-align: center;
      padding: 20px;
      background: #1e293b;
      color: white;
      font-size: 12px;
    }
    .contact-info {
      background: #dbeafe;
      padding: 15px;
      border-radius: 8px;
      margin-top: 20px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎯 Nouvelle Demande de Contact</h1>
      <p>NCE Energie - Formulaire de Contact</p>
    </div>
    
    <div class="content">
      <div class="info-card">
        <div class="field">
          <span class="label">📋 Service:</span>
          <span class="value"><strong>${getServiceLabel(data.service)}</strong></span>
        </div>
        
        <div class="field">
          <span class="label">👤 Client:</span>
          <span class="value"><strong>${data.firstName} ${data.lastName}</strong></span>
        </div>
        
        <div class="field">
          <span class="label">📧 Email:</span>
          <span class="value">
            <a href="mailto:${data.email}" style="color: #2c5aa0; text-decoration: none;">
              ${data.email}
            </a>
          </span>
        </div>
        
        <div class="field">
          <span class="label">📞 Téléphone:</span>
          <span class="value">
            <a href="tel:${data.phone}" style="color: #2c5aa0; text-decoration: none;">
              ${data.phone}
            </a>
          </span>
        </div>
        
        <div class="field">
          <span class="label">🏢 Type de projet:</span>
          <span class="value badge">${getProjectTypeLabel(data.projectType)}</span>
        </div>
        
        <div class="field" style="align-items: flex-start;">
          <span class="label">💬 Message:</span>
          <div class="value">
            <div class="message-box">${data.message.replace(/\n/g, '<br>')}</div>
          </div>
        </div>
        
        <div class="field">
          <span class="label">🕐 Date:</span>
          <span class="value">${new Date().toLocaleString('fr-FR', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}</span>
        </div>
      </div>
      
      <div class="contact-info">
        <strong>📞 Contactez rapidement le client:</strong><br>
        <a href="tel:${data.phone}" style="color: #2c5aa0; text-decoration: none; font-weight: 600;">${data.phone}</a> | 
        <a href="mailto:${data.email}" style="color: #2c5aa0; text-decoration: none; font-weight: 600;">${data.email}</a>
      </div>
    </div>
    
    <div class="footer">
      <p>NCE Energie • Sécurité & Énergie Intelligente</p>
      <p>📞 +212 662-385179 • 📧 nceenergiemaroc@gmail.com</p>
    </div>
  </div>
</body>
</html>
  `;
}

function generateConfirmationEmail(data) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { 
      font-family: 'Segoe UI', Arial, sans-serif; 
      line-height: 1.6; 
      color: #333; 
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      margin: 0;
      padding: 20px;
    }
    .container { 
      max-width: 600px; 
      margin: 0 auto; 
      background: white; 
      border-radius: 15px;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(0,0,0,0.1);
    }
    .header { 
      background: linear-gradient(135deg, #10b981 0%, #059669 100%); 
      color: white; 
      padding: 30px; 
      text-align: center; 
    }
    .header h1 { 
      margin: 0; 
      font-size: 24px; 
      font-weight: 600;
    }
    .content { 
      padding: 30px; 
      background: #f8fafc;
    }
    .message-box {
      background: white;
      border-radius: 10px;
      padding: 20px;
      margin: 20px 0;
      border-left: 4px solid #10b981;
    }
    .contact-info {
      background: #d1fae5;
      padding: 15px;
      border-radius: 8px;
      text-align: center;
      margin-top: 20px;
    }
    .footer {
      text-align: center;
      padding: 20px;
      background: #1e293b;
      color: white;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>✅ Message Bien Reçu !</h1>
      <p>NCE Energie - Confirmation de Réception</p>
    </div>
    
    <div class="content">
      <p>Bonjour <strong>${data.firstName}</strong>,</p>
      
      <p>Nous avons bien reçu votre demande concernant <strong>${getServiceLabel(data.service)}</strong> et nous vous en remercions.</p>
      
      <div class="message-box">
        <p><strong>Notre engagement:</strong></p>
        <ul>
          <li>📞 Nous vous contacterons sous 24 heures ouvrables</li>
          <li>🎯 Étude gratuite de votre projet</li>
          <li>💡 Solutions personnalisées selon vos besoins</li>
          <li>⚡ Intervention rapide sur tout le Maroc</li>
        </ul>
      </div>
      
      <div class="contact-info">
        <strong>📞 Contactez-nous directement:</strong><br>
        <span style="color: #059669; font-weight: 600;">+212 662-385179</span><br>
        <span style="color: #059669; font-weight: 600;">nceenergiemaroc@gmail.com</span>
      </div>
      
      <p style="text-align: center; margin-top: 20px;">
        <em>L'équipe NCE Energie</em>
      </p>
    </div>
    
    <div class="footer">
      <p>NCE Energie • Votre partenaire sécurité et énergie</p>
      <p>Interphone Vidéo • Sécurité • Énergie Intelligente • Contrôle d'Accès</p>
    </div>
  </div>
</body>
</html>
  `;
}

function getServiceLabel(service) {
  const services = {
    interphone: 'Systèmes d\'interphone vidéo',
    securite: 'Système de sécurité',
    energie: 'Contrôle intelligent de l\'énergie',
    acces: 'Contrôle d\'accès intelligent',
    autre: 'Autre demande'
  };
  return services[service] || service;
}

function getProjectTypeLabel(projectType) {
  const types = {
    residential: '🏠 Résidentiel',
    commercial: '🏢 Commercial',
    industrial: '🏭 Industriel'
  };
  return types[projectType] || projectType;
}

module.exports = emailController;