import * as pdfjsLib from 'pdfjs-dist';

// Configure pdfjs worker for browser/electron
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
}

export interface PdfDocumentInfo {
  numPages: number;
  pdfDoc: pdfjsLib.PDFDocumentProxy;
}

export async function loadPdfDocument(fileOrUrl: string | File): Promise<PdfDocumentInfo> {
  let source: any;
  if (typeof fileOrUrl === 'string') {
    source = fileOrUrl;
  } else {
    const arrayBuffer = await fileOrUrl.arrayBuffer();
    // Copy array buffer as Uint8Array so Worker won't neuter the original buffer
    source = { data: new Uint8Array(arrayBuffer) };
  }

  const loadingTask = pdfjsLib.getDocument(source);
  const pdfDoc = await loadingTask.promise;
  return {
    numPages: pdfDoc.numPages,
    pdfDoc,
  };
}

export async function renderPdfPageToCanvas(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  scale: number = 1.5
): Promise<{ width: number; height: number }> {
  const page = await pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale });

  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');

  // CRITICAL: Fill with pure white background before rendering PDF
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvasContext: ctx,
    viewport,
  }).promise;

  return {
    width: canvas.width,
    height: canvas.height,
  };
}
