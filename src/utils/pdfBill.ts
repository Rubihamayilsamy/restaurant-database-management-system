import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Order, RestaurantSettings } from '../types/restaurant';
import { formatDateTime } from './format';

const RUPEE_GLYPH_CACHE = new Map<string, string>();

/**
 * Generates a consistent Bill Number from an Order ID.
 * Example: "ORD-1001" -> "BILL1001"
 */
export function getBillNumber(orderId: string): string {
  const digits = orderId.match(/\d+$/);
  if (digits) {
    return `BILL${digits[0].padStart(3, '0')}`;
  }
  const clean = orderId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return clean.startsWith('BILL') ? clean : `BILL${clean || '001'}`;
}

export function getPdfFilename(orderId: string): string {
  return `Restaurant_Bill_${getBillNumber(orderId)}.pdf`;
}

/**
 * Formats a plain numeric INR value without the currency symbol
 * (so we can stamp a crisp vector/canvas ₹ glyph beside it in jsPDF).
 */
function formatAmountPlain(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Renders the Indian Rupee symbol (₹) to a high-DPI transparent PNG data URL
 * so it displays sharply in jsPDF without relying on external font CDNs.
 */
function getRupeeGlyph(colorHex: string, bold = false): string {
  const key = `${colorHex}_${bold ? 'b' : 'r'}`;
  const cached = RUPEE_GLYPH_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 60;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = colorHex;
    ctx.font = `${bold ? '700' : '500'} 44px "DM Sans", "Segoe UI", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('₹', canvas.width / 2, 46);
  }
  const dataUrl = canvas.toDataURL('image/png');
  RUPEE_GLYPH_CACHE.set(key, dataUrl);
  return dataUrl;
}

function drawRightAlignedRupeeAmount(
  doc: jsPDF,
  amount: number,
  rightX: number,
  baselineY: number,
  options: {
    fontSize: number;
    colorHex: string;
    rgb: [number, number, number];
    bold?: boolean;
  },
): void {
  const { fontSize, colorHex, rgb, bold = false } = options;
  doc.setFont('helvetica', bold ? 'bold' : 'normal');
  doc.setFontSize(fontSize);
  doc.setTextColor(rgb[0], rgb[1], rgb[2]);

  const text = formatAmountPlain(amount);
  const textWidth = doc.getTextWidth(text);
  doc.text(text, rightX, baselineY, { align: 'right' });

  const imgH = fontSize * 0.42;
  const imgW = imgH * (48 / 60);
  const imgX = rightX - textWidth - imgW - 0.6;
  const imgY = baselineY - imgH * 0.8;

  try {
    doc.addImage(getRupeeGlyph(colorHex, bold), 'PNG', imgX, imgY, imgW, imgH);
  } catch {
    // Fallback text marker if canvas image fails in a restricted environment
    doc.text('Rs.', rightX - textWidth - 1, baselineY, { align: 'right' });
  }
}

export function downloadBillPdf(order: Order, settings: RestaurantSettings): string {
  if (!order || !order.id) {
    throw new Error('No order selected. Please select a valid order before downloading.');
  }
  if (!Array.isArray(order.items) || order.items.length === 0) {
    throw new Error('This order has no food items to include on the invoice.');
  }

  const subtotal = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const gstRate = typeof order.gstRate === 'number' ? order.gstRate : settings.gstRate || 5;
  const gstAmount = Number(((subtotal * gstRate) / 100).toFixed(2));
  const cgstAmount = Number((gstAmount / 2).toFixed(2));
  const sgstAmount = Number((gstAmount - cgstAmount).toFixed(2));
  const grandTotal = Number((subtotal + gstAmount).toFixed(2));

  const billNumber = getBillNumber(order.id);
  const filename = getPdfFilename(order.id);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  // Color palette matching app branding
  const espresso: [number, number, number] = [35, 31, 26];
  const muted: [number, number, number] = [107, 98, 87];
  const saffron: [number, number, number] = [217, 93, 36];
  const herb: [number, number, number] = [22, 101, 52];
  const amber: [number, number, number] = [180, 83, 9];
  const border: [number, number, number] = [216, 206, 191];
  const creamBg: [number, number, number] = [250, 246, 240];

  // Top accent bar
  doc.setFillColor(saffron[0], saffron[1], saffron[2]);
  doc.rect(0, 0, pageWidth, 3.5, 'F');

  let y = 16;

  // Restaurant Header (Left)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(espresso[0], espresso[1], espresso[2]);
  doc.text('Restaurant Management System', marginX, y);

  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(muted[0], muted[1], muted[2]);
  if (settings.name && settings.name.toLowerCase() !== 'restaurant management system') {
    doc.text(settings.name, marginX, y);
    y += 4.5;
  }
  const addressLines = doc.splitTextToSize(settings.address || 'Address not specified', 105);
  doc.setFontSize(8.5);
  doc.text(addressLines, marginX, y);
  y += addressLines.length * 4;

  const contactParts: string[] = [];
  if (settings.phone) contactParts.push(`Phone: ${settings.phone}`);
  if (settings.email) contactParts.push(`Email: ${settings.email}`);
  if (contactParts.length > 0) {
    doc.text(contactParts.join('  |  '), marginX, y);
    y += 4;
  }
  if (settings.gstin) {
    doc.setFont('courier', 'normal');
    doc.text(`GSTIN: ${settings.gstin}`, marginX, y);
    y += 4;
  }

  // Invoice Metadata Block (Right)
  const rightX = pageWidth - marginX;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(saffron[0], saffron[1], saffron[2]);
  doc.text('TAX INVOICE', rightX, 16, { align: 'right' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(muted[0], muted[1], muted[2]);
  doc.text('Bill No:', rightX - 28, 22.5, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(espresso[0], espresso[1], espresso[2]);
  doc.text(billNumber, rightX, 22.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(muted[0], muted[1], muted[2]);
  doc.text('Order ID:', rightX - 28, 27.5, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(espresso[0], espresso[1], espresso[2]);
  doc.text(order.id, rightX, 27.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(muted[0], muted[1], muted[2]);
  doc.text('Bill Date:', rightX - 28, 32.5, { align: 'right' });
  doc.setTextColor(espresso[0], espresso[1], espresso[2]);
  doc.text(formatDateTime(order.createdAt), rightX, 32.5, { align: 'right' });

  // Horizontal divider
  y = Math.max(y, 38) + 2;
  doc.setDrawColor(espresso[0], espresso[1], espresso[2]);
  doc.setLineWidth(0.5);
  doc.line(marginX, y, rightX, y);
  y += 6;

  // Customer Details Box
  doc.setFillColor(creamBg[0], creamBg[1], creamBg[2]);
  doc.setDrawColor(border[0], border[1], border[2]);
  doc.setLineWidth(0.25);
  doc.roundedRect(marginX, y, contentWidth, 21, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(muted[0], muted[1], muted[2]);
  doc.text('CUSTOMER DETAILS', marginX + 4, y + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(espresso[0], espresso[1], espresso[2]);
  doc.text(order.customerName || 'Walk-in Customer', marginX + 4, y + 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(muted[0], muted[1], muted[2]);
  doc.text(
    `Phone: ${order.customerPhone || '—'}${order.customerEmail ? `  |  ${order.customerEmail}` : ''}`,
    marginX + 4,
    y + 17,
  );

  // Order meta on right of customer box
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(muted[0], muted[1], muted[2]);
  doc.text('ORDER DETAILS', rightX - 4, y + 5.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(espresso[0], espresso[1], espresso[2]);
  doc.text(`Table / Type: ${order.tableLabel || 'Takeaway'}`, rightX - 4, y + 11.5, {
    align: 'right',
  });
  doc.text(`Order Status: ${order.status}`, rightX - 4, y + 17, { align: 'right' });

  y += 27;

  // Food Items Table
  const tableBody = order.items.map((item) => [
    item.foodName,
    String(item.quantity),
    formatAmountPlain(item.price),
    formatAmountPlain(item.price * item.quantity),
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX, bottom: 20 },
    head: [['Food Item', 'Quantity', 'Unit Price (Rs.)', 'Total (Rs.)']],
    body: tableBody,
    theme: 'plain',
    headStyles: {
      fillColor: espresso,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
      cellPadding: { top: 3.5, right: 3.5, bottom: 3.5, left: 3.5 },
    },
    bodyStyles: {
      fontSize: 9.2,
      textColor: espresso,
      cellPadding: { top: 3.5, right: 3.5, bottom: 3.5, left: 3.5 },
      lineColor: border,
      lineWidth: { bottom: 0.2 },
    },
    alternateRowStyles: {
      fillColor: [252, 250, 247],
    },
    columnStyles: {
      0: { cellWidth: 'auto', halign: 'left' },
      1: { cellWidth: 24, halign: 'right' },
      2: { cellWidth: 38, halign: 'right' },
      3: { cellWidth: 40, halign: 'right', fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      // Rewrite header labels cleanly with space for rupee icon visual consistency
      if (data.section === 'head') {
        if (data.column.index === 1) data.cell.styles.halign = 'right';
        if (data.column.index === 2) {
          data.cell.text = ['Unit Price'];
          data.cell.styles.halign = 'right';
        }
        if (data.column.index === 3) {
          data.cell.text = ['Total'];
          data.cell.styles.halign = 'right';
        }
      }
    },
    didDrawCell: (data) => {
      // Stamp crisp ₹ glyph to the left of Unit Price and Total cell values
      if (data.section === 'body' && (data.column.index === 2 || data.column.index === 3)) {
        const text = data.cell.text.join('');
        const isBold = data.column.index === 3;
        doc.setFont('helvetica', isBold ? 'bold' : 'normal');
        doc.setFontSize(9.2);
        const textWidth = doc.getTextWidth(text);
        const imgH = 3.6;
        const imgW = imgH * (48 / 60);
        const imgX = data.cell.x + data.cell.width - 3.5 - textWidth - imgW - 0.5;
        const imgY = data.cell.y + data.cell.height / 2 - imgH / 2 - 0.1;
        try {
          doc.addImage(getRupeeGlyph('#231F1A', isBold), 'PNG', imgX, imgY, imgW, imgH);
        } catch {
          // Leave plain amount if canvas image fails
        }
      }
    },
  });

  // Get final table Y position safely
  const docWithTable = doc as jsPDF & { lastAutoTable?: { finalY: number } };
  let summaryY = (docWithTable.lastAutoTable?.finalY ?? y + 30) + 8;

  // Ensure enough room on page for totals + payment + thank you footer (~75mm)
  if (summaryY + 72 > pageHeight - 12) {
    doc.addPage();
    summaryY = 20;
  }

  // Left side: Payment Status & Method Box + Notes
  doc.setFillColor(creamBg[0], creamBg[1], creamBg[2]);
  doc.setDrawColor(border[0], border[1], border[2]);
  doc.setLineWidth(0.25);
  doc.roundedRect(marginX, summaryY, 82, 27, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(muted[0], muted[1], muted[2]);
  doc.text('PAYMENT SUMMARY', marginX + 4, summaryY + 5.5);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(espresso[0], espresso[1], espresso[2]);
  doc.text('Payment Status:', marginX + 4, summaryY + 12.5);
  doc.setFont('helvetica', 'bold');
  const statusColor = order.paymentStatus === 'Paid' ? herb : amber;
  doc.setTextColor(statusColor[0], statusColor[1], statusColor[2]);
  doc.text(order.paymentStatus, marginX + 34, summaryY + 12.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(espresso[0], espresso[1], espresso[2]);
  doc.text('Payment Method:', marginX + 4, summaryY + 18.5);
  doc.setFont('helvetica', 'bold');
  doc.text(order.paymentMethod, marginX + 34, summaryY + 18.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(muted[0], muted[1], muted[2]);
  doc.text(
    `All amounts in Indian Rupees (INR).`,
    marginX + 4,
    summaryY + 23.8,
  );

  if (order.notes) {
    const noteLines = doc.splitTextToSize(`Notes: ${order.notes}`, 82);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(muted[0], muted[1], muted[2]);
    doc.text(noteLines, marginX, summaryY + 33);
  }

  // Right side: Subtotal, GST (5%), Grand Total
  const totalsLeftX = pageWidth - marginX - 78;
  let ty = summaryY + 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(muted[0], muted[1], muted[2]);
  doc.text('Subtotal', totalsLeftX, ty);
  drawRightAlignedRupeeAmount(doc, subtotal, rightX, ty, {
    fontSize: 9.5,
    colorHex: '#231F1A',
    rgb: espresso,
  });

  ty += 6.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(muted[0], muted[1], muted[2]);
  doc.text(`CGST (${gstRate / 2}%)`, totalsLeftX, ty);
  drawRightAlignedRupeeAmount(doc, cgstAmount, rightX, ty, {
    fontSize: 8.5,
    colorHex: '#6B6257',
    rgb: muted,
  });

  ty += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(muted[0], muted[1], muted[2]);
  doc.text(`SGST (${gstRate / 2}%)`, totalsLeftX, ty);
  drawRightAlignedRupeeAmount(doc, sgstAmount, rightX, ty, {
    fontSize: 8.5,
    colorHex: '#6B6257',
    rgb: muted,
  });

  ty += 6.5;
  doc.setDrawColor(border[0], border[1], border[2]);
  doc.setLineWidth(0.25);
  doc.line(totalsLeftX, ty - 4, rightX, ty - 4);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(espresso[0], espresso[1], espresso[2]);
  doc.text(`GST (${gstRate}%)`, totalsLeftX, ty);
  drawRightAlignedRupeeAmount(doc, gstAmount, rightX, ty, {
    fontSize: 9.2,
    colorHex: '#231F1A',
    rgb: espresso,
    bold: true,
  });

  // Grand Total Divider & Highlight Row
  ty += 8;
  doc.setDrawColor(espresso[0], espresso[1], espresso[2]);
  doc.setLineWidth(0.6);
  doc.line(totalsLeftX, ty - 4.5, rightX, ty - 4.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(espresso[0], espresso[1], espresso[2]);
  doc.text('Grand Total', totalsLeftX, ty + 1.5);
  drawRightAlignedRupeeAmount(doc, grandTotal, rightX, ty + 1.5, {
    fontSize: 12.5,
    colorHex: '#D95D24',
    rgb: saffron,
    bold: true,
  });

  // Bottom Thank You Message
  const footerY = Math.max(ty + 22, summaryY + 52);
  doc.setDrawColor(border[0], border[1], border[2]);
  doc.setLineWidth(0.25);
  doc.line(marginX, footerY, rightX, footerY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(espresso[0], espresso[1], espresso[2]);
  doc.text('Thank You for Visiting Us!', pageWidth / 2, footerY + 8, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(muted[0], muted[1], muted[2]);
  doc.text(
    `Computer-generated tax invoice · ${settings.name || 'Restaurant Management System'}`,
    pageWidth / 2,
    footerY + 13.5,
    { align: 'center' },
  );

  // Add subtle page numbering on every page if invoice spans multiple pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(muted[0], muted[1], muted[2]);
    if (totalPages > 1) {
      doc.text(`Page ${p} of ${totalPages}`, rightX, pageHeight - 8, { align: 'right' });
    }
    doc.text(billNumber, marginX, pageHeight - 8);
  }

  doc.save(filename);
  return filename;
}
