import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";

async function blobToDataUrl(blob: Blob): Promise<string> {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read image blob"));
    reader.readAsDataURL(blob);
  });
}

/**
 * Exports a DOM element representing an A4 sheet (210mm x 297mm) to a
 * single-page A4 PDF file and triggers browser download.
 * Temporarily inlines any external http(s) <img> sources so CORS/cacheBust
 * never breaks PDF generation.
 */
export async function downloadElementAsA4Pdf(
  element: HTMLElement,
  fileName: string,
): Promise<void> {
  const prevTransform = element.style.transform;
  element.style.transform = "none";

  const imgs = Array.from(element.querySelectorAll("img"));
  const originalSrcs: Array<{ img: HTMLImageElement; src: string }> = [];

  try {
    for (const img of imgs) {
      const src = img.getAttribute("src") || "";
      if (src.startsWith("http://") || src.startsWith("https://")) {
        try {
          const resp = await fetch(src, { mode: "cors" });
          if (resp.ok) {
            const dataUrl = await blobToDataUrl(await resp.blob());
            originalSrcs.push({ img, src });
            img.src = dataUrl;
          }
        } catch {
          // If fetch fails, leave original src and let html-to-image try
        }
      }
    }

    const dataUrl = await toPng(element, {
      quality: 1,
      pixelRatio: 2.5,
      backgroundColor: "#ffffff",
      cacheBust: false,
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
    for (const { img, src } of originalSrcs) {
      img.src = src;
    }
    element.style.transform = prevTransform;
  }
}
