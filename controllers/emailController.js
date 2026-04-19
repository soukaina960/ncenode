const Contact = require("../models/Contact");
const { createTransporter } = require("../config/emailConfig");

exports.submitContact = async (req, res) => {
  try {
    // Enregistrer dans la base de données
    const contact = await Contact.create({
      ...req.body,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"]
    });

    // Email content
    const htmlContent = `
      <h2>Nouveau message de contact</h2>
      <p><strong>Nom:</strong> ${req.body.firstName} ${req.body.lastName}</p>
      <p><strong>Email:</strong> ${req.body.email}</p>
      <p><strong>Téléphone:</strong> ${req.body.phone}</p>
      <p><strong>Service:</strong> ${req.body.service}</p>
      <p><strong>Type de projet:</strong> ${req.body.projectType}</p>
      <p><strong>Message:</strong></p>
      <p>${req.body.message}</p>
    `;

    const transporter = createTransporter();

    await transporter.sendMail({
      from: `"Site NCE" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER, // l’email où tu reçois les messages
      subject: `Nouveau contact - ${req.body.firstName} ${req.body.lastName}`,
      html: htmlContent
    });

    res.json({
      success: true,
      message: "Votre message a été envoyé avec succès !"
    });

  } catch (error) {
    console.error("❌ Erreur Contact:", error.message, error.stack);

    res.status(500).json({
      success: false,
      message: "Une erreur s'est produite lors de l'envoi"
    });
  }
};
