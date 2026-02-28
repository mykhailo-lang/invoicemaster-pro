
/**
 * Generates a high-quality PDF from a DOM element using html2canvas and jsPDF.
 */
export const generatePDF = async (elementId: string, fileName: string = 'invoice.pdf') => {
  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`Element with id "${elementId}" not found.`);
    return;
  }

  try {
    // @ts-ignore - html2canvas is loaded via CDN
    const canvas = await window.html2canvas(element, {
      scale: 2, // Increase scale for better quality
      useCORS: true, // Allow loading external images (logos)
      logging: false,
      backgroundColor: '#ffffff'
    });

    const imgData = canvas.toDataURL('image/png');
    
    // @ts-ignore - jspdf is loaded via CDN
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const imgProps = pdf.getImageProperties(imgData);
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(fileName);
    
    return true;
  } catch (error) {
    console.error('Error generating PDF:', error);
    return false;
  }
};
