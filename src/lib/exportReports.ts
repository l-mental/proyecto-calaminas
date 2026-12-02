import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import JSZip from 'jszip';
import { formatBs, type BillingType, type SaleRecord, type SalesSummaryBreakdown } from '../types/calaminas';

export interface ReportExportMeta {
  title: string;
  generatedBy: string;
  isAccountant: boolean;
  fromDate?: string;
  toDate?: string;
  clientLabel?: string;
  billingTypeLabel?: string;
  branchLabel?: string;
}

function escapeXml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colIndexToLetters(idx: number): string {
  let n = idx + 1;
  let letters = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

type CellValue = string | number;

function buildWorksheetXml(rows: CellValue[][], headerRowIndices: number[] = [0]): string {
  const rowXml = rows
    .map((cells, rIdx) => {
      const styleIdx = headerRowIndices.includes(rIdx) ? ' s="1"' : '';
      const cellsXml = cells
        .map((val, cIdx) => {
          const ref = `${colIndexToLetters(cIdx)}${rIdx + 1}`;
          if (typeof val === 'number' && Number.isFinite(val)) {
            return `<c r="${ref}"${styleIdx}><v>${val}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"${styleIdx}><is><t xml:space="preserve">${escapeXml(val)}</t></is></c>`;
        })
        .join('');
      return `<row r="${rIdx + 1}">${cellsXml}</row>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${rowXml}</sheetData>
</worksheet>`;
}

export async function exportSalesToExcel(
  sales: SaleRecord[],
  summary: SalesSummaryBreakdown,
  meta: ReportExportMeta
): Promise<void> {
  // Enforce accountant isolation even at export time
  const safeSales = meta.isAccountant
    ? sales.filter((s) => (s.billingType || 'NO_FACTURADA') === 'FACTURADA')
    : sales;

  const detailRows: CellValue[][] = [
    [
      'Comprobante',
      'Fecha',
      'Tipo Facturación',
      'Cliente',
      'NIT / CI',
      'Sucursal',
      'Método Pago',
      'Detalle Calaminas',
      'Metraje (ml)',
      'Base Imponible (Bs)',
      'Incremento 16% (Bs)',
      'Total (Bs)',
      'Estado',
    ],
  ];

  for (const s of safeSales) {
    const billingType: BillingType = s.billingType || 'NO_FACTURADA';
    const base = typeof s.baseTotal === 'number' ? s.baseTotal : s.total;
    const tax = typeof s.invoiceTaxAmount === 'number' ? s.invoiceTaxAmount : 0;
    const itemsSummary = s.items
      .map((i) => `${i.quantity}x ${i.productName} (${i.colorName}, Cal.${i.gauge}, ${i.lengthMeters}m)`)
      .join(' | ');

    detailRows.push([
      s.invoiceNumber,
      new Date(s.createdAt).toLocaleString('es-BO'),
      billingType === 'FACTURADA' ? 'FACTURADA (+16%)' : 'NO FACTURADA',
      s.clientName,
      s.clientNit,
      s.branchName,
      s.paymentMethod,
      itemsSummary,
      Number(s.totalLinearMeters || 0),
      Number(base.toFixed(2)),
      Number(tax.toFixed(2)),
      Number(s.total.toFixed(2)),
      s.status,
    ]);
  }

  const summaryRows: CellValue[][] = [
    ['Concepto Contable — ACERLIM Cubriendo tu Hogar', 'Valor'],
    ['Reporte', meta.title],
    ['Generado por', meta.generatedBy],
    ['Fecha de Emisión', new Date().toLocaleString('es-BO')],
    ['Rango de Fechas', `${meta.fromDate || 'Inicio'} al ${meta.toDate || 'Hoy'}`],
    ['Filtro Cliente', meta.clientLabel || 'Todos'],
    ['Filtro Tipo Facturación', meta.isAccountant ? 'SOLO FACTURADAS (+16%)' : meta.billingTypeLabel || 'Todas'],
    ['', ''],
    ['Cantidad Ventas Facturadas', summary.invoicedCount],
    ['Base Imponible Facturada (Bs)', Number(summary.invoicedBaseTotal.toFixed(2))],
    ['Monto Acumulado 16% (Bs)', Number(summary.invoicedTax16Total.toFixed(2))],
    ['Total Ventas Facturadas (Bs)', Number(summary.invoicedTotal.toFixed(2))],
  ];

  if (!meta.isAccountant) {
    summaryRows.push(
      ['Cantidad Ventas No Facturadas', summary.nonInvoicedCount ?? 0],
      ['Total Ventas No Facturadas (Bs)', Number((summary.nonInvoicedTotal ?? 0).toFixed(2))],
      ['Cantidad Total General', summary.generalCount ?? 0],
      ['Total General de Ventas (Bs)', Number((summary.generalTotal ?? 0).toFixed(2))]
    );
  }

  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
  );

  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Detalle_Ventas" sheetId="1" r:id="rId1"/>
    <sheet name="Resumen_Contable" sheetId="2" r:id="rId2"/>
  </sheets>
</workbook>`
  );

  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
  );

  zip.file(
    'xl/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1D4ED8"/></patternFill></fill>
  </fills>
  <borders count="1"><border/></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
  </cellXfs>
</styleSheet>`
  );

  zip.file('xl/worksheets/sheet1.xml', buildWorksheetXml(detailRows, [0]));
  zip.file('xl/worksheets/sheet2.xml', buildWorksheetXml(summaryRows, [0]));

  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `acerlim-${meta.isAccountant ? 'facturacion' : 'reporte-ventas'}-${new Date()
    .toISOString()
    .slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportSalesToPdf(
  sales: SaleRecord[],
  summary: SalesSummaryBreakdown,
  meta: ReportExportMeta
): void {
  const safeSales = meta.isAccountant
    ? sales.filter((s) => (s.billingType || 'NO_FACTURADA') === 'FACTURADA')
    : sales;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  // ACERLIM Royal Blue & Gold Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 297, 24, 'F');
  doc.setFillColor(234, 179, 8);
  doc.rect(0, 24, 297, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('ACERLIM · CUBRIENDO TU HOGAR', 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(meta.title, 14, 18);

  doc.setTextColor(250, 204, 21);
  doc.text(`Emitido: ${new Date().toLocaleString('es-BO')} · Por: ${meta.generatedBy}`, 283, 18, {
    align: 'right',
  });

  // Filters Metadata Line
  doc.setTextColor(51, 65, 85);
  doc.setFontSize(8.5);
  const filterInfo = [
    `Período: ${meta.fromDate || 'Inicio'} — ${meta.toDate || 'Hoy'}`,
    `Cliente: ${meta.clientLabel || 'Todos'}`,
    `Tipo: ${meta.isAccountant ? 'Exclusivo Facturadas (+16%)' : meta.billingTypeLabel || 'Todas'}`,
    meta.branchLabel ? `Sucursal: ${meta.branchLabel}` : null,
  ]
    .filter(Boolean)
    .join('   |   ');
  doc.text(filterInfo, 14, 32);

  // Summary Boxes
  let xCursor = 14;
  const drawStatBox = (label: string, val: string, r: number, g: number, b: number) => {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(xCursor, 36, 65, 16, 2, 2, 'FD');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.text(label, xCursor + 3, 42);
    doc.setFontSize(11);
    doc.setTextColor(r, g, b);
    doc.text(val, xCursor + 3, 49);
    xCursor += 68;
  };

  drawStatBox(`VENTAS FACTURADAS (${summary.invoicedCount})`, formatBs(summary.invoicedTotal), 29, 78, 216);
  drawStatBox('BASE IMPONIBLE FACTURADA', formatBs(summary.invoicedBaseTotal), 15, 23, 42);
  drawStatBox('ACUMULADO 16% FACTURACIÓN', formatBs(summary.invoicedTax16Total), 180, 83, 9);

  if (!meta.isAccountant) {
    drawStatBox(
      `NO FACTURADAS (${summary.nonInvoicedCount ?? 0}) | TOTAL (${summary.generalCount ?? 0})`,
      `${formatBs(summary.nonInvoicedTotal ?? 0)} | ${formatBs(summary.generalTotal ?? 0)}`,
      5,
      150,
      105
    );
  }

  const head = [
    [
      'Comprobante',
      'Fecha',
      'Tipo',
      'Cliente / NIT',
      'Sucursal',
      'Pago',
      'Base (Bs)',
      '16% (Bs)',
      'Total (Bs)',
      'Estado',
    ],
  ];

  const body = safeSales.map((s) => {
    const billingType: BillingType = s.billingType || 'NO_FACTURADA';
    const base = typeof s.baseTotal === 'number' ? s.baseTotal : s.total;
    const tax = typeof s.invoiceTaxAmount === 'number' ? s.invoiceTaxAmount : 0;
    return [
      s.invoiceNumber,
      new Date(s.createdAt).toLocaleDateString('es-BO'),
      billingType === 'FACTURADA' ? 'FACTURADA (+16%)' : 'NO FACTURADA',
      `${s.clientName}\nNIT: ${s.clientNit}`,
      s.branchName,
      s.paymentMethod,
      base.toFixed(2),
      tax.toFixed(2),
      s.total.toFixed(2),
      s.status,
    ];
  });

  autoTable(doc, {
    startY: 56,
    head,
    body,
    styles: { fontSize: 7.5, cellPadding: 2.2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [29, 78, 216], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      6: { halign: 'right' },
      7: { halign: 'right' },
      8: { halign: 'right', fontStyle: 'bold' },
    },
  });

  doc.save(
    `acerlim-${meta.isAccountant ? 'facturacion' : 'reporte-ventas'}-${new Date()
      .toISOString()
      .slice(0, 10)}.pdf`
  );
}
