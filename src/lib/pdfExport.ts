import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";

/**
 * Exports a DOM element representing an A4 sheet (210mm x 297mm) to a
 * single-page A4 PDF file and triggers browser download.
 */
export async function downloadElementAsA4Pdf(
  element: HTMLElement,
  fileName: string,
): Promise<void> {
  // Temporarily clear any mobile preview scaling on parent wrapper if present
  const prevTransform = element.style.transform;
  element.style.transform = "none";

  try {
    const dataUrl = await toPng(element, {
      quality: 1,
      pixelRatio: 2.5,
      backgroundColor: "#ffffff",
      cacheBust: true,
      filter: (node) => {
        if (node instanceof HTMLElement && node.dataset.pdfHide === "true") {
          return false;
        }
        return true;
      },
    });

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    // Exact A4 dimensions in mm: 210 x 297
    pdf.addImage(dataUrl, "PNG", 0, 0, 210, 297, undefined, "FAST");
    pdf.save(fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`);
  } finally {
    element.style.transform = prevTransform;
  }
}
