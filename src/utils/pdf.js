import { jsPDF } from 'jspdf';

export function createTextPdf(title, sections, filename) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin = 42;
  let y = 52;

  const addHeader = () => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(title, margin, y);
    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(`Generated ${new Date().toLocaleString()}`, margin, y);
    doc.setTextColor(20);
    y += 22;
  };

  const addPageNumber = () => {
    const page = doc.getNumberOfPages();
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text(`Page ${page}`, width - margin - 30, height - 20);
    doc.setTextColor(20);
  };

  addHeader();

  sections.forEach(section => {
    if (y > height - 90) { doc.addPage(); y = 52; addHeader(); }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(section.heading, margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);

    section.rows.forEach(row => {
      const lines = doc.splitTextToSize(row, width - margin * 2);
      if (y + lines.length * 12 > height - 50) { doc.addPage(); y = 52; addHeader(); }
      doc.text(lines, margin, y);
      y += lines.length * 12 + 4;
    });
    y += 10;
  });

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text(`Page ${i} of ${pages}`, width - margin - 55, height - 20);
  }

  doc.save(filename);
  return doc;
}

export function exportObjectListPdf(title, rows, filename) {
  const sections = rows.length
    ? [{ heading: 'Details', rows }]
    : [{ heading: 'Details', rows: ['No records found.'] }];
  return createTextPdf(title, sections, filename);
}
