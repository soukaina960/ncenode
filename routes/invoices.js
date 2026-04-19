const express = require('express');
const PDFDocument = require('pdfkit');
const Invoice = require('../models/Invoice');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

// Générer un numéro de facture unique
const generateInvoiceNumber = async () => {
  const count = await Invoice.countDocuments();
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `FAC-${year}${month}-${String(count + 1).padStart(4, '0')}`;
};

// POST /api/invoices - Créer une facture
router.post('/', auth, async (req, res) => {
  try {
    const { clientId, items, dueDate } = req.body;
    
    const subtotal = items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
    const tax = subtotal * 0.2; // 20% TVA
    const total = subtotal + tax;

    const invoice = new Invoice({
      invoiceNumber: await generateInvoiceNumber(),
      clientId,
      clientInfo: req.body.clientInfo,
      items,
      subtotal,
      tax,
      total,
      dueDate: new Date(dueDate),
      status: 'draft'
    });

    await invoice.save();

    res.status(201).json({
      success: true,
      message: 'Facture créée avec succès',
      invoice
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la facture'
    });
  }
});

// GET /api/invoices/client/:clientId - Factures d'un client
router.get('/client/:clientId', auth, async (req, res) => {
  try {
    const invoices = await Invoice.find({ clientId: req.params.clientId })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      invoices
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des factures'
    });
  }
});

// GET /api/invoices - Toutes les factures (Admin)
router.get('/', adminAuth, async (req, res) => {
  try {
    const invoices = await Invoice.find()
      .populate('clientId', 'nom prenom email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      invoices
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des factures'
    });
  }
});

// GET /api/invoices/:id/pdf - Générer PDF facture
router.get('/:id/pdf', auth, async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('clientId');

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Facture non trouvée'
      });
    }

    const doc = new PDFDocument();
    const filename = `facture-${invoice.invoiceNumber}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);

    doc.pipe(res);

    // En-tête
    doc.fontSize(20).text('ELECTRO SOLUTION', 50, 50);
    doc.fontSize(10).text('123 Rue de l\'Électricité', 50, 75);
    doc.text('75001 Paris - France', 50, 90);
    doc.text('Tél: +33 1 23 45 67 89', 50, 105);
    doc.text('Email: contact@electrosolution.fr', 50, 120);

    // Informations facture
    doc.fontSize(16).text('FACTURE', 400, 50);
    doc.fontSize(10);
    doc.text(`N°: ${invoice.invoiceNumber}`, 400, 75);
    doc.text(`Date: ${invoice.createdAt.toLocaleDateString('fr-FR')}`, 400, 90);
    doc.text(`Échéance: ${invoice.dueDate.toLocaleDateString('fr-FR')}`, 400, 105);

    // Client
    const client = invoice.clientId;
    doc.text('CLIENT:', 50, 160);
    doc.text(`${client.prenom} ${client.nom}`, 50, 175);
    doc.text(client.email, 50, 190);
    doc.text(client.telephone, 50, 205);
    if (client.adresse) {
      doc.text(`${client.adresse.rue}`, 50, 220);
      doc.text(`${client.adresse.codePostal} ${client.adresse.ville}`, 50, 235);
    }

    // Tableau des articles
    let y = 280;
    doc.fontSize(12);
    
    // En-tête du tableau
    doc.text('Description', 50, y);
    doc.text('Quantité', 300, y);
    doc.text('Prix Unitaire', 370, y);
    doc.text('Total', 450, y);
    
    y += 20;
    doc.moveTo(50, y).lineTo(500, y).stroke();
    y += 10;

    // Articles
    doc.fontSize(10);
    invoice.items.forEach(item => {
      doc.text(item.product.name, 50, y);
      doc.text(item.quantity.toString(), 300, y);
      doc.text(`${item.unitPrice.toFixed(2)}DH`, 370, y);
      doc.text(`${item.total.toFixed(2)}DH`, 450, y);
      y += 20;
    });

    // Total
    y += 10;
    doc.moveTo(350, y).lineTo(500, y).stroke();
    y += 20;
    
    doc.fontSize(12);
    doc.text('Sous-total:', 350, y);
    doc.text(`${invoice.subtotal.toFixed(2)}DH`, 450, y);
    y += 20;
    
    doc.text('TVA (20%):', 350, y);
    doc.text(`${invoice.tax.toFixed(2)}DH`, 450, y);
    y += 20;
    
    doc.fontSize(14).text('TOTAL:', 350, y);
    doc.text(`${invoice.total.toFixed(2)}DH`, 450, y);

    doc.end();

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération du PDF'
    });
  }
});

module.exports = router;