import { jsPDF } from 'jspdf';
import { CURRENCIES, Invoice } from '../types/invoice';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [124, 58, 237];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return [124, 58, 237];
  return [r, g, b];
}

function formatPdfMoney(amount: number, currencyCode: Invoice['currency']): string {
  const prefix = CURRENCIES[currencyCode]?.pdfPrefix ?? '$';
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${prefix}${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function downloadInvoicePdf(
  invoice: Invoice,
  options?: { autoPrint?: boolean }
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  const [ar, ag, ab] = hexToRgb(invoice.accentColor || '#7C3AED');
  const isCentered = invoice.templateId === 'centered-business';

  let y = 40;

  const tryAddLogo = (x: number, logoY: number, size: number) => {
    if (!invoice.logoDataUrl) return false;
    try {
      const format = invoice.logoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(invoice.logoDataUrl, format, x, logoY, size, size);
      return true;
    } catch {
      return false;
    }
  };

  if (isCentered) {
    // Template 1: Centered Business details, Bill From (left) and Bill To (right) corners, Invoice below
    doc.setFillColor(ar, ag, ab);
    doc.rect(0, 0, pageWidth, 6, 'F');

    if (invoice.logoDataUrl) {
      const added = tryAddLogo(pageWidth / 2 - 22, y, 44);
      if (added) y += 54;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42);
    doc.text(invoice.billFrom.name || 'Your Business', pageWidth / 2, y, { align: 'center' });
    y += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    const centerAddress = [
      invoice.billFrom.address?.replace(/\n/g, ', '),
      [invoice.billFrom.phone, invoice.billFrom.email].filter(Boolean).join('  |  '),
      invoice.billFrom.taxId ? `Tax ID: ${invoice.billFrom.taxId}` : '',
    ].filter(Boolean);

    for (const line of centerAddress) {
      const wrapped = doc.splitTextToSize(line, contentWidth - 80);
      doc.text(wrapped, pageWidth / 2, y, { align: 'center' });
      y += wrapped.length * 12;
    }

    y += 10;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 22;

    // Bill From (Left Corner) & Bill To (Right Corner)
    const startBlockY = y;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('BILL FROM', margin, y);
    doc.text('BILL TO', pageWidth - margin, y, { align: 'right' });

    y += 14;
    let leftY = y;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(invoice.billFrom.name || 'Your Business', margin, leftY);
    leftY += 13;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    if (invoice.billFrom.address) {
      const lines = doc.splitTextToSize(invoice.billFrom.address, 220);
      doc.text(lines, margin, leftY);
      leftY += lines.length * 12;
    }
    if (invoice.billFrom.phone) {
      doc.text(invoice.billFrom.phone, margin, leftY);
      leftY += 12;
    }
    if (invoice.billFrom.email) {
      doc.text(invoice.billFrom.email, margin, leftY);
      leftY += 12;
    }

    let rightY = startBlockY + 14;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(invoice.billTo.name || 'Client', pageWidth - margin, rightY, { align: 'right' });
    rightY += 13;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    if (invoice.billTo.address) {
      const lines = doc.splitTextToSize(invoice.billTo.address, 220);
      doc.text(lines, pageWidth - margin, rightY, { align: 'right' });
      rightY += lines.length * 12;
    }
    if (invoice.billTo.phone) {
      doc.text(invoice.billTo.phone, pageWidth - margin, rightY, { align: 'right' });
      rightY += 12;
    }
    if (invoice.billTo.email) {
      doc.text(invoice.billTo.email, pageWidth - margin, rightY, { align: 'right' });
      rightY += 12;
    }

    y = Math.max(leftY, rightY) + 18;

    // Invoice Meta Strip below Bill From / Bill To
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(margin, y, contentWidth, 46, 4, 4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('INVOICE NUMBER', margin + 14, y + 16);
    doc.text('ISSUE DATE', margin + 170, y + 16);
    doc.text('DUE DATE', margin + 290, y + 16);
    doc.text('STATUS', pageWidth - margin - 14, y + 16, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(ar, ag, ab);
    doc.text(invoice.invoiceNumber, margin + 14, y + 33);
    doc.setTextColor(15, 23, 42);
    doc.text(invoice.issueDate, margin + 170, y + 33);
    doc.text(invoice.dueDate, margin + 290, y + 33);
    doc.text(invoice.status.toUpperCase(), pageWidth - margin - 14, y + 33, { align: 'right' });

    y += 66;
  } else {
    // Template 2: Modern Split (Dark banner header + two-column cards)
    doc.setFillColor(10, 10, 15);
    doc.rect(0, 0, pageWidth, 118, 'F');

    let leftHeaderX = margin;
    if (invoice.logoDataUrl) {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(margin, 28, 46, 46, 4, 4, 'F');
      tryAddLogo(margin + 3, 31, 40);
      leftHeaderX = margin + 58;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(255, 255, 255);
    doc.text(invoice.billFrom.name || 'Your Business', leftHeaderX, 46);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(203, 213, 225);
    const metaInfo = [invoice.billFrom.email, invoice.billFrom.phone].filter(Boolean).join(' · ');
    if (metaInfo) doc.text(metaInfo, leftHeaderX, 62);
    if (invoice.billFrom.taxId) doc.text(`Tax ID: ${invoice.billFrom.taxId}`, leftHeaderX, 75);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(ar, ag, ab);
    doc.text('INVOICE', pageWidth - margin, 42, { align: 'right' });

    doc.setFontSize(15);
    doc.setTextColor(255, 255, 255);
    doc.text(invoice.invoiceNumber, pageWidth - margin, 62, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(203, 213, 225);
    doc.text(`Issued: ${invoice.issueDate}  |  Due: ${invoice.dueDate}`, pageWidth - margin, 80, {
      align: 'right',
    });

    y = 142;

    // Side-by-side Bill From / Bill To
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('BILL FROM', margin, y);
    doc.text('BILL TO', margin + contentWidth / 2 + 10, y);

    y += 14;
    let leftY = y;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(invoice.billFrom.name || 'Your Business', margin, leftY);
    leftY += 13;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    if (invoice.billFrom.address) {
      const lines = doc.splitTextToSize(invoice.billFrom.address, 220);
      doc.text(lines, margin, leftY);
      leftY += lines.length * 12;
    }

    let rightY = y;
    const col2X = margin + contentWidth / 2 + 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(invoice.billTo.name || 'Client', col2X, rightY);
    rightY += 13;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    if (invoice.billTo.address) {
      const lines = doc.splitTextToSize(invoice.billTo.address, 220);
      doc.text(lines, col2X, rightY);
      rightY += lines.length * 12;
    }
    if (invoice.billTo.phone) {
      doc.text(invoice.billTo.phone, col2X, rightY);
      rightY += 12;
    }
    if (invoice.billTo.email) {
      doc.text(invoice.billTo.email, col2X, rightY);
      rightY += 12;
    }

    y = Math.max(leftY, rightY) + 24;
  }

  // Line Items Table Header
  const drawTableHeader = (startY: number) => {
    doc.setFillColor(isCentered ? 10 : ar, isCentered ? 10 : ag, isCentered ? 15 : ab);
    doc.roundedRect(margin, startY, contentWidth, 26, 3, 3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text('SERVICE & DESCRIPTION', margin + 10, startY + 16);
    doc.text('QTY', margin + contentWidth - 190, startY + 16, { align: 'right' });
    doc.text('RATE', margin + contentWidth - 105, startY + 16, { align: 'right' });
    doc.text('TOTAL', pageWidth - margin - 10, startY + 16, { align: 'right' });
    return startY + 34;
  };

  y = drawTableHeader(y);

  for (const item of invoice.lineItems) {
    const title = item.serviceName || item.description || 'Service';
    const desc = item.serviceName && item.description ? item.description : '';
    const titleLines = doc.splitTextToSize(title, 250);
    const descLines = desc ? doc.splitTextToSize(desc, 250) : [];
    const rowHeight = Math.max(24, titleLines.length * 12 + descLines.length * 11 + 10);

    if (y + rowHeight > pageHeight - 130) {
      doc.addPage();
      y = 40;
      y = drawTableHeader(y);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(titleLines, margin + 10, y + 10);

    if (descLines.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text(descLines, margin + 10, y + 10 + titleLines.length * 12);
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    doc.text(String(item.quantity), margin + contentWidth - 190, y + 10, { align: 'right' });
    doc.text(formatPdfMoney(item.rate, invoice.currency), margin + contentWidth - 105, y + 10, {
      align: 'right',
    });

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(
      formatPdfMoney(item.quantity * item.rate, invoice.currency),
      pageWidth - margin - 10,
      y + 10,
      { align: 'right' }
    );

    y += rowHeight;
    doc.setDrawColor(241, 245, 249);
    doc.line(margin, y - 2, pageWidth - margin, y - 2);
  }

  y += 18;

  // Totals & Payment Block
  const summaryStartY = y;
  let notesY = summaryStartY;

  if (invoice.paymentMethod) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('PAYMENT METHOD', margin, notesY);
    notesY += 13;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    const pmText = invoice.upiId
      ? `${invoice.paymentMethod} (${invoice.upiId})`
      : invoice.paymentMethod;
    doc.text(pmText, margin, notesY);
    notesY += 18;
  }

  if (invoice.terms) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('TERMS & CONDITIONS', margin, notesY);
    notesY += 13;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    const termLines = doc.splitTextToSize(invoice.terms, 270);
    doc.text(termLines, margin, notesY);
  }

  const labelX = pageWidth - margin - 175;
  const valX = pageWidth - margin;
  let totY = summaryStartY;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Subtotal', labelX, totY);
  doc.text(formatPdfMoney(invoice.subtotal, invoice.currency), valX, totY, { align: 'right' });
  totY += 16;

  if (invoice.discountAmount > 0) {
    doc.text('Discount', labelX, totY);
    doc.setTextColor(5, 150, 105);
    doc.text(`-${formatPdfMoney(invoice.discountAmount, invoice.currency)}`, valX, totY, {
      align: 'right',
    });
    doc.setTextColor(71, 85, 105);
    totY += 16;
  }

  doc.text(`Tax (${invoice.taxRate}%)`, labelX, totY);
  doc.text(formatPdfMoney(invoice.taxAmount, invoice.currency), valX, totY, { align: 'right' });
  totY += 12;

  doc.setDrawColor(226, 232, 240);
  doc.line(labelX, totY, valX, totY);
  totY += 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Total', labelX, totY);
  doc.setTextColor(ar, ag, ab);
  doc.text(formatPdfMoney(invoice.totalAmount, invoice.currency), valX, totY, { align: 'right' });

  if (options?.autoPrint) {
    doc.autoPrint();
  }

  const safeFilename = (invoice.invoiceNumber || 'invoice').replace(/[^A-Za-z0-9_-]/g, '_');
  const suffix = options?.autoPrint ? '_print' : '';
  doc.save(`${safeFilename}${suffix}.pdf`);
}
