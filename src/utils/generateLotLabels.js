// import QRCode from "qrcode";
// import { jsPDF } from "jspdf";

// /**
//  * Generates a QR code as a data URL string for the given text.
//  */
// async function generateQRDataUrl(text) {
//   try {
//     return await QRCode?.toDataURL(text, {
//       width: 120,
//       margin: 1,
//       color: { dark: "#000000", light: "#ffffff" },
//     });
//   } catch {
//     return null;
//   }
// }

// /**
//  * Generates and downloads a PDF with one label per lot line.
//  * Each label contains: customer name, document ID, tool/part info, quantity, and a QR code with the Lote ID.
//  *
//  * @param {object} params
//  * @param {string} params.documentId
//  * @param {string} params.customerName
//  * @param {string} params.receptionDate
//  * @param {Array}  params.lines  - saved lines with lote_id from DB
//  */
// export async function generateLotLabelsPDF({ documentId, customerName, receptionDate, lines }) {
//   // Label dimensions in mm (A6 landscape-ish: 148 x 105)
//   const LABEL_W = 148;
//   const LABEL_H = 105;

//   const doc = new jsPDF({
//     orientation: "landscape",
//     unit: "mm",
//     format: [LABEL_W, LABEL_H],
//   });

//   const validLines = lines?.filter((l) => (l?.partNumber && l?.tool && l?.quantity) || (l?.numeroParte && l?.cantidad));

//   for (let i = 0; i < validLines?.length; i++) {
//     const line = validLines?.[i];
//     const loteId = line?.loteId || line.idLote || `LOTE-${new Date()?.getFullYear()}-${String(i + 1)?.padStart(4, "0")}`;

//     if (i > 0) {
//       doc?.addPage([LABEL_W, LABEL_H], "landscape");
//     }

//     // ── Background & border ──────────────────────────────────────────────
//     doc?.setFillColor(255, 255, 255);
//     doc?.rect(0, 0, LABEL_W, LABEL_H, "F");
//     doc?.setDrawColor(30, 64, 175); // blue border
//     doc?.setLineWidth(1.2);
//     doc?.rect(3, 3, LABEL_W - 6, LABEL_H - 6, "S");

//     // ── Header bar ───────────────────────────────────────────────────────
//     doc?.setFillColor(30, 64, 175);
//     doc?.rect(3, 3, LABEL_W - 6, 14, "F");
//     doc?.setTextColor(255, 255, 255);
//     doc?.setFontSize(10);
//     doc?.setFont("helvetica", "bold");
//     doc?.text("ETIQUETA DE LOTE", LABEL_W / 2, 12, { align: "center" });

//     // ── Lote ID badge ────────────────────────────────────────────────────
//     doc?.setFillColor(239, 246, 255);
//     doc?.setDrawColor(147, 197, 253);
//     doc?.setLineWidth(0.5);
//     doc?.roundedRect(5, 20, 90, 10, 2, 2, "FD");
//     doc?.setTextColor(30, 64, 175);
//     doc?.setFontSize(9);
//     doc?.setFont("helvetica", "bold");
//     doc?.text(`Lote ID: ${loteId}`, 50, 26.5, { align: "center" });

//     // ── Document ID ──────────────────────────────────────────────────────
//     doc?.setTextColor(80, 80, 80);
//     doc?.setFontSize(7.5);
//     doc?.setFont("helvetica", "normal");
//     doc?.text(`Documento: ${documentId}`, 5, 35);

//     // ── Customer ─────────────────────────────────────────────────────────
//     doc?.setTextColor(20, 20, 20);
//     doc?.setFontSize(8.5);
//     doc?.setFont("helvetica", "bold");
//     doc?.text("Cliente:", 5, 43);
//     doc?.setFont("helvetica", "normal");
//     doc?.text(customerName || "—", 22, 43);

//     // ── Tool / Part Number ───────────────────────────────────────────────
//     doc?.setFont("helvetica", "bold");
//     doc?.text("Herramienta:", 5, 51);
//     doc?.setFont("helvetica", "normal");
//     const toolText = line?.tool || line?.numeroParte || line?.partNumber || "—";
//     doc?.text(toolText, 32, 51);

//     // ── Description ──────────────────────────────────────────────────────
//     if (line?.description || line?.descripcion) {
//       doc?.setFont("helvetica", "bold");
//       doc?.text("Descripción:", 5, 59);
//       doc?.setFont("helvetica", "normal");
//       const descLines = doc?.splitTextToSize(line?.description || line?.descripcion, 85);
//       doc?.text(descLines?.[0], 32, 59);
//     }

//     // ── Quantity ─────────────────────────────────────────────────────────
//     doc?.setFont("helvetica", "bold");
//     doc?.text("Cantidad:", 5, 67);
//     doc?.setFont("helvetica", "normal");
//     doc?.text(String(line?.quantity || line?.cantidad || "—"), 24, 67);

//     // ── Reception Date ───────────────────────────────────────────────────
//     doc?.setFont("helvetica", "bold");
//     doc?.text("Fecha Recepción:", 5, 75);
//     doc?.setFont("helvetica", "normal");
//     doc?.text(receptionDate || "—", 40, 75);

//     // ── QR Code (right side) ─────────────────────────────────────────────
//     const qrDataUrl = await generateQRDataUrl(loteId);
//     if (qrDataUrl) {
//       doc?.addImage(qrDataUrl, "PNG", LABEL_W - 42, 18, 36, 36);
//       doc?.setTextColor(100, 100, 100);
//       doc?.setFontSize(6.5);
//       doc?.setFont("helvetica", "normal");
//       doc?.text(loteId, LABEL_W - 24, 57, { align: "center" });
//     }

//     // ── Footer ───────────────────────────────────────────────────────────
//     doc?.setDrawColor(200, 200, 200);
//     doc?.setLineWidth(0.3);
//     doc?.line(5, LABEL_H - 12, LABEL_W - 5, LABEL_H - 12);
//     doc?.setTextColor(130, 130, 130);
//     doc?.setFontSize(6.5);
//     doc?.setFont("helvetica", "italic");
//     doc?.text(
//       `Generado: ${new Date()?.toLocaleString("es-MX")}   |   Línea ${i + 1} de ${validLines?.length}`,
//       LABEL_W / 2,
//       LABEL_H - 6,
//       { align: "center" }
//     );
//   }

//   doc?.save(`Etiquetas_${documentId}.pdf`);
// }


///////////////Tamaño correcto/////////////////////////////
// import QRCode from "qrcode";
// import { jsPDF } from "jspdf";

// /**
//  * Generate QR Data URL
//  */
// async function generateQRDataUrl(text) {
//   try {
//     return await QRCode.toDataURL(text, {
//       width: 180,
//       margin: 1,
//       color: {
//         dark: "#000000",
//         light: "#ffffff",
//       },
//     });
//   } catch {
//     return null;
//   }
// }

// /**
//  * PDF Labels 3x2 pulgadas
//  */
// export async function generateLotLabelsPDF({
//   documentId,
//   customerName,
//   receptionDate,
//   lines,
// }) {
//   // 3 x 2 pulgadas
//   const LABEL_W = 76.2;
//   const LABEL_H = 50.8;

//   const doc = new jsPDF({
//     orientation: "landscape",
//     unit: "mm",
//     format: [LABEL_W, LABEL_H],
//   });

//   const validLines = lines?.filter(
//     (l) =>
//       (l?.partNumber && l?.tool && l?.quantity) ||
//       (l?.numeroParte && l?.cantidad)
//   );

//   for (let i = 0; i < validLines.length; i++) {
//     const line = validLines[i];

//     const loteId =
//       line?.loteId ||
//       line?.idLote ||
//       `LOTE-${new Date().getFullYear()}-${String(i + 1).padStart(4, "0")}`;

//     if (i > 0) {
//       doc.addPage([LABEL_W, LABEL_H], "landscape");
//     }

//     // Fondo
//     doc.setFillColor(255, 255, 255);
//     doc.rect(0, 0, LABEL_W, LABEL_H, "F");

//     // Borde
//     doc.setDrawColor(30, 64, 175);
//     doc.setLineWidth(0.6);
//     doc.rect(1.5, 1.5, LABEL_W - 3, LABEL_H - 3);

//     // HEADER
//     doc.setFillColor(30, 64, 175);
//     doc.rect(1.5, 1.5, LABEL_W - 3, 6, "F");

//     doc.setTextColor(255, 255, 255);
//     doc.setFont("helvetica", "bold");
//     doc.setFontSize(7);
//     doc.text("ETIQUETA DE LOTE", LABEL_W / 2, 5.5, {
//       align: "center",
//     });

//     // BADGE LOTE
//     doc.setFillColor(239, 246, 255);
//     doc.roundedRect(3, 9, 36, 5, 1, 1, "FD");

//     doc.setTextColor(30, 64, 175);
//     doc.setFontSize(5.5);
//     doc.setFont("helvetica", "bold");
//     doc.text(`Lote: ${loteId}`, 21, 12.5, {
//       align: "center",
//     });

//     // DATOS
//     doc.setTextColor(0, 0, 0);

//     let y = 17;

//     const drawField = (label, value) => {
//       doc.setFont("helvetica", "bold");
//       doc.setFontSize(5);
//       doc.text(label, 3, y);

//       doc.setFont("helvetica", "normal");
//       doc.text(String(value || "—"), 18, y);

//       y += 5;
//     };

//     drawField("Doc:", documentId);
//     drawField("Cliente:", customerName);

//     drawField(
//       "Herr:",
//       line?.tool ||
//         line?.numeroParte ||
//         line?.partNumber
//     );

//     drawField(
//       "Cant:",
//       line?.quantity || line?.cantidad
//     );

//     drawField("Fecha:", receptionDate);

//     // DESCRIPCION
//     if (line?.description || line?.descripcion) {
//       doc.setFont("helvetica", "bold");
//       doc.text("Desc:", 3, y);

//       doc.setFont("helvetica", "normal");

//       const desc = doc.splitTextToSize(
//         line?.description || line?.descripcion,
//         34
//       );

//       doc.text(desc[0], 18, y);

//       y += 4;
//     }

//     // QR
//     const qrDataUrl = await generateQRDataUrl(loteId);

//     if (qrDataUrl) {
//       doc.addImage(
//         qrDataUrl,
//         "PNG",
//         LABEL_W - 23,
//         11,
//         18,
//         18
//       );

//       doc.setFontSize(4);
//       doc.setTextColor(90, 90, 90);

//       doc.text(
//         loteId,
//         LABEL_W - 14,
//         31,
//         {
//           align: "center",
//         }
//       );
//     }

//     // FOOTER
//     doc.setDrawColor(220, 220, 220);
//     doc.line(3, LABEL_H - 6, LABEL_W - 3, LABEL_H - 6);

//     doc.setFontSize(3.5);
//     doc.setTextColor(120, 120, 120);

//     doc.text(
//       `${i + 1}/${validLines.length}`,
//       LABEL_W / 2,
//       LABEL_H - 2.5,
//       {
//         align: "center",
//       }
//     );
//   }

//   doc.save(`Etiquetas_${documentId}.pdf`);
// }


//VERSION CARGADA EN PRODUCCION
// import QRCode from "qrcode";
// import { jsPDF } from "jspdf";

// async function generateQRDataUrl(text) {
//   try {
//     return await QRCode.toDataURL(text, {
//       width: 220,
//       margin: 1,
//       color: {
//         dark: "#000000",
//         light: "#ffffff",
//       },
//     });
//   } catch {
//     return null;
//   }
// }

// function splitTitleInTwoLines(text, maxChars = 28) {
//   const cleanText = String(text || "").trim();

//   if (cleanText.length <= maxChars) {
//     return [cleanText];
//   }

//   const middle = Math.ceil(cleanText.length / 2);

//   let splitIndex = cleanText.indexOf(" ", middle);

//   if (splitIndex === -1) {
//     splitIndex = cleanText.lastIndexOf(" ", middle);
//   }

//   if (splitIndex === -1) {
//     splitIndex = middle;
//   }

//   return [
//     cleanText.substring(0, splitIndex).trim(),
//     cleanText.substring(splitIndex).trim(),
//   ];
// }

// export async function generateLotLabelsPDF({
//   documentId,
//   customerName,
//   receptionDate,
//   lines,
// }) {
//   const LABEL_W = 76.2; // 3 pulgadas
//   const LABEL_H = 50.8; // 2 pulgadas

//   const doc = new jsPDF({
//     // orientation: "landscape",
//     orientation: "portrait",
//     unit: "mm",
//     format: [LABEL_H, LABEL_W],
//     // format: [LABEL_W, LABEL_H],
//   });

//   const validLines =
//     lines?.filter(
//       (l) =>
//         (l?.partNumber && l?.tool && l?.quantity) ||
//         (l?.numeroParte && l?.cantidad)
//     ) || [];

//   for (let i = 0; i < validLines.length; i++) {
//     const line = validLines[i];

//     const loteId =
//       line?.loteId ||
//       line?.idLote ||
//       `LOTE-${new Date().getFullYear()}-${String(i + 1).padStart(4, "0")}`;

//     if (i > 0) {
//       doc.addPage([LABEL_W, LABEL_H], "landscape");
//     }

//     // Fondo
//     doc.setFillColor(255, 255, 255);
//     doc.rect(0, 0, LABEL_W, LABEL_H, "F");

//     // Borde negro
//     doc.setDrawColor(0, 0, 0);
//     doc.setLineWidth(0.7);
//     doc.rect(1.5, 1.5, LABEL_W - 3, LABEL_H - 3);

//     // Header negro más alto
//     const HEADER_H = 12;

//     doc.setFillColor(0, 0, 0);
//     doc.rect(1.5, 1.5, LABEL_W - 3, HEADER_H, "F");

//     const titulo =
//       line?.description ||
//       line?.descripcion ||
//       "ETIQUETA DE LOTE";

//     const tituloLineas = splitTitleInTwoLines(titulo, 28);

//     doc.setTextColor(255, 255, 255);
//     doc.setFont("helvetica", "bold");

//     if (tituloLineas.length === 2) {
//       doc.setFontSize(8);//6.8

//       doc.text(tituloLineas[0], LABEL_W / 2, 6.2, {
//         align: "center",
//       });

//       doc.text(tituloLineas[1], LABEL_W / 2, 10.2, {
//         align: "center",
//       });
//     } else {
//       doc.setFontSize(8.5);

//       doc.text(tituloLineas[0], LABEL_W / 2, 9, {
//         align: "center",
//       });
//     }

//     // Datos
//     doc.setTextColor(0, 0, 0);

//     let y = 20;

//     const labelX = 4;
//     const valueX = 18;
//     const maxValueWidth = 28;

//     const drawField = (label, value) => {
//       doc.setFont("helvetica", "bold");
//       doc.setFontSize(8);
//       doc.text(label, labelX, y);

//       doc.setFont("helvetica", "normal");
//       doc.setFontSize(8);

//       const texto = String(value || "—");
//       const textLines = doc.splitTextToSize(texto, maxValueWidth);

//       doc.text(textLines[0], valueX, y);

//       y += 6;
//     };

//     drawField("Doc:", documentId);
//     drawField("Cliente:", customerName);
//     drawField(
//       "Herr:",
//       line?.tool || line?.numeroParte || line?.partNumber
//     );
//     drawField("Cant:", line?.quantity || line?.cantidad);
//     drawField("Fecha:", receptionDate);

//     // QR
//     const qrDataUrl = await generateQRDataUrl(loteId);

//     if (qrDataUrl) {
//       const QR_SIZE = 27;
//       const QR_X = LABEL_W - QR_SIZE - 5;
//       const QR_Y = 21;
//       const QR_CENTER = QR_X + QR_SIZE / 2;

//       doc.setFont("helvetica", "bold");
//       doc.setFontSize(8);
//       doc.setTextColor(0, 0, 0);

//       doc.text(loteId, QR_CENTER, 18, {
//         align: "center",
//       });

//       doc.addImage(qrDataUrl, "PNG", QR_X, QR_Y, QR_SIZE, QR_SIZE);
//     }
//   }

//   doc.save(`Etiquetas_${documentId}.pdf`);
// }

//////////VERSION ETIQUETA AJUSTADA 29*90 IMPRESORA BROTHER////////////////
// import QRCode from "qrcode";
// import { jsPDF } from "jspdf";

// async function generateQRDataUrl(text) {
//   try {
//     return await QRCode.toDataURL(text, {
//       width: 180,
//       margin: 1,
//       color: { dark: "#000000", light: "#ffffff" },
//     });
//   } catch { return null; }
// }

// function splitTitleInTwoLines(text, maxChars = 18) {
//   const cleanText = String(text || "").trim();
//   if (cleanText.length <= maxChars) return [cleanText];
//   const middle = Math.ceil(cleanText.length / 2);
//   let splitIndex = cleanText.indexOf(" ", middle);
//   if (splitIndex === -1) splitIndex = cleanText.lastIndexOf(" ", middle);
//   if (splitIndex === -1) splitIndex = middle;
//   return [
//     cleanText.substring(0, splitIndex).trim(),
//     cleanText.substring(splitIndex).trim(),
//   ];
// }

// export async function generateLotLabelsPDF({
//   documentId,
//   customerName,
//   receptionDate,
//   lines,
// }) {
//   const LABEL_W = 29; 
//   const LABEL_H = 90; 

//   const doc = new jsPDF({
//     orientation: "portrait",
//     unit: "mm",
//     format: [LABEL_W, LABEL_H], 
//   });

//   const validLines = lines?.filter(l => (l?.partNumber && l?.tool) || (l?.numeroParte)) || [];

//   for (let i = 0; i < validLines.length; i++) {
//     const line = validLines[i];
//     const loteId = line?.loteId || line?.idLote || `LOTE-${i + 1}`;

//     if (i > 0) {
//       doc.addPage([LABEL_W, LABEL_H], "portrait");
//     }

//     // Fondo y Borde
//     doc.setFillColor(255, 255, 255);
//     doc.rect(0, 0, LABEL_W, LABEL_H, "F");
//     doc.setDrawColor(0, 0, 0);
//     doc.setLineWidth(0.3);
//     doc.rect(1, 1, LABEL_W - 2, LABEL_H - 2);

//     // Header compacto
//     doc.setFillColor(0, 0, 0);
//     doc.rect(1, 1, LABEL_W - 2, 9, "F");

//     const titulo = line?.description || line?.descripcion || "ETIQUETA LOTE";
//     const tituloLineas = splitTitleInTwoLines(titulo, 18);
//     doc.setTextColor(255, 255, 255);
//     doc.setFont("helvetica", "bold");

//     if (tituloLineas.length === 2) {
//       doc.setFontSize(7);
//       doc.text(tituloLineas[0], LABEL_W / 2, 4, { align: "center" });
//       doc.text(tituloLineas[1], LABEL_W / 2, 7.5, { align: "center" });
//     } else {
//       doc.setFontSize(8);
//       doc.text(tituloLineas[0], LABEL_W / 2, 6.5, { align: "center" });
//     }

//     // Datos - Ajuste de interlineado para evitar encimamiento
//     doc.setTextColor(0, 0, 0);
//     let y = 15; // Punto de inicio
//     const labelX = 3;
//     const maxValueWidth = 23;

//     const drawField = (label, value) => {
//       doc.setFont("helvetica", "bold");
//       doc.setFontSize(6.5);
//       doc.text(label, labelX, y);
//       y += 3.5; // Espacio pequeño entre etiqueta y valor
      
//       doc.setFont("helvetica", "normal");
//       doc.setFontSize(7.5);
//       const texto = String(value || "—");
//       // Permitimos que el texto largo se divida en líneas si es necesario
//       const textLines = doc.splitTextToSize(texto, maxValueWidth);
//       doc.text(textLines[0], labelX, y);
//       y += 5.5; // Espacio hacia la siguiente etiqueta
//     };

//     drawField("DOC:", documentId);
//     drawField("CLIENTE:", customerName);
//     drawField("HERR:", line?.tool || line?.numeroParte || "N/A");
    
//     // SEPARAMOS Cantidad y Fecha para que no se encimen
//     drawField("CANTIDAD:", line?.quantity || line?.cantidad);
//     drawField("FECHA:", receptionDate);

//     // --- SECCIÓN QR Y LOTE (FIJOS AL FINAL) ---
//     const qrDataUrl = await generateQRDataUrl(loteId);
//     if (qrDataUrl) {
//       const QR_SIZE = 20; 
//       const QR_X = (LABEL_W - QR_SIZE) / 2;
//       const QR_Y = 67; // Lo bajamos un poco más para dar aire a los textos superiores

//       doc.setFont("helvetica", "bold");
//       // Fuente dinámica para el lote completo
//       const fontSize = loteId.length > 15 ? 6 : 7.5;
//       doc.setFontSize(fontSize);
      
//       doc.text(loteId, LABEL_W / 2, QR_Y - 2, { align: "center" });
//       doc.addImage(qrDataUrl, "PNG", QR_X, QR_Y, QR_SIZE, QR_SIZE);
//     }
//   }

//    doc.save(`Etiquetas_${documentId}.pdf`);
  
// }

/////////////////////////////////////////////////////
////////////Nueva version de etiqueta más profesional tamaño 95mm*5mm


// import QRCode from "qrcode";
// import { jsPDF } from "jspdf";

// async function generateQRDataUrl(text) {
//   try {
//     return await QRCode.toDataURL(text, {
//       width: 250, // Mayor resolución para un QR más nítido
//       margin: 1,
//       color: { dark: "#000000", light: "#ffffff" },
//     });
//   } catch { return null; }
// }

// export async function generateLotLabelsPDF({
//   documentId,
//   customerName,
//   receptionDate,
//   lines,
// }) {
//   // MEDIDAS REALES SOLICITADAS (95mm x 65mm)
//   const LABEL_W = 95; 
//   const LABEL_H = 65; 
  
//   const doc = new jsPDF({
//     orientation: "landscape",
//     unit: "mm",
//     format: [LABEL_H, LABEL_W], // [alto, ancho]
//   });

//   const validLines = lines?.filter(l => l?.partNumber || l?.numeroParte || l?.description || l?.descripcion) || [];

//   for (let i = 0; i < validLines.length; i++) {
//     const line = validLines[i];
//     const loteId = line?.loteId || line?.idLote || `LOTE-${i + 1}`;

//     if (i > 0) {
//       doc.addPage([LABEL_H, LABEL_W], "landscape");
//     }

//     // 1. Fondo y Borde de la etiqueta
//     doc.setFillColor(255, 255, 255);
//     doc.rect(0, 0, LABEL_W, LABEL_H, "F");
//     doc.setDrawColor(0, 0, 0);
//     doc.setLineWidth(0.5);
//     doc.rect(2, 2, LABEL_W - 4, LABEL_H - 4); // Margen interno de 2mm

//     // 2. Encabezado / Título de la Franja Negra (Más elegante y visible)
//     doc.setFillColor(0, 0, 0);
//     doc.rect(2, 2, LABEL_W - 4, 10, "F");

//     const titulo = line?.description || line?.descripcion || "INFORMACIÓN DE LOTE";
//     doc.setTextColor(255, 255, 255);
//     doc.setFont("helvetica", "bold");
//     doc.setFontSize(12);
//     doc.text(titulo.toUpperCase(), LABEL_W / 2, 8.5, { align: "center" });

//     // 3. Sección de Datos (Columna Izquierda)
//     doc.setTextColor(0, 0, 0);
//     let y = 19; // Punto de inicio debajo del encabezado
//     const labelX = 6;
//     const maxValueWidth = 45; // Espacio generoso para el texto antes de chocar con el QR

//     const drawField = (label, value) => {
//       // Etiqueta en negrita
//       doc.setFont("helvetica", "bold");
//       doc.setFontSize(8.5);
//       doc.text(label, labelX, y);
      
//       // Valor en fuente normal (Soporta salto de línea automático si es muy largo)
//       doc.setFont("helvetica", "normal");
//       doc.setFontSize(10);
//       const texto = String(value || "—");
//       const textLines = doc.splitTextToSize(texto, maxValueWidth);
      
//       // Renderizamos el valor (un poco más a la derecha o abajo según prefieras, aquí abajo para orden)
//       doc.text(textLines, labelX, y + 4.5);
      
//       // Calculamos el salto dinámico por si el texto ocupó 2 líneas
//       y += 6 + (textLines.length * 4.5); 
//     };

//     // Imprimimos los campos principales organizados verticalmente
//     drawField("DOCUMENTO / DOC:", documentId);
//     drawField("CLIENTE / CUSTOMER:", customerName);
//     drawField("HERRAMIENTA / TOOL:", line?.tool || line?.numeroParte || "N/A");

//     // 4. Bloque de Cantidad y Fecha (Lado inferior izquierdo, en paralelo)
//     doc.setFont("helvetica", "bold");
//     doc.setFontSize(8.5);
//     doc.text("CANTIDAD:", labelX, 54);
//     doc.text("FECHA:", labelX + 22, 54);

//     doc.setFont("helvetica", "normal");
//     doc.setFontSize(11);
//     doc.text(String(line?.quantity || line?.cantidad || "0"), labelX, 59);
//     doc.text(String(receptionDate || "—"), labelX + 22, 59);

//     // 5. Sección del QR y Código de Lote (Columna Derecha Fija)
//     const qrDataUrl = await generateQRDataUrl(loteId);
//     if (qrDataUrl) {
//       const QR_SIZE = 30; // Tamaño excelente para lectura rápida
//       const QR_X = LABEL_W - QR_SIZE - 6; // Alineado a la derecha con margen de 6mm
//       const QR_Y = 16; 

//       // Renderizar el código QR
//       doc.addImage(qrDataUrl, "PNG", QR_X, QR_Y, QR_SIZE, QR_SIZE);

//       // Recuadro y texto para el ID del LOTE justo abajo del QR
//       doc.setFont("helvetica", "bold");
//       doc.setFontSize(9);
//       doc.text("LOTE ID", QR_X + (QR_SIZE / 2), 51, { align: "center" });
      
//       // Código de lote destacado
//       doc.setFontSize(11);
//       doc.text(loteId, QR_X + (QR_SIZE / 2), 57, { align: "center" });
//     }
//   }

//   // Guardar el PDF con las dimensiones correctas
//   doc.save(`Etiquetas_${documentId}.pdf`);
// }

/////////////////////////ETIQUETAS 95MM*65MM//////////////////////////////
import QRCode from "qrcode";
import { jsPDF } from "jspdf";

async function generateQRDataUrl(text) {
  try {
    return await QRCode.toDataURL(text, {
      width: 250,
      margin: 0, 
      color: { dark: "#000000", light: "#ffffff" },
    });
  } catch { return null; }
}

function splitTitleInTwoLines(text, maxChars = 24) {
  const cleanText = String(text || "").trim();
  if (cleanText.length <= maxChars) return [cleanText];
  const middle = Math.ceil(cleanText.length / 2);
  let splitIndex = cleanText.indexOf(" ", middle);
  if (splitIndex === -1) splitIndex = cleanText.lastIndexOf(" ", middle);
  if (splitIndex === -1) splitIndex = middle;
  return [
    cleanText.substring(0, splitIndex).trim(),
    cleanText.substring(splitIndex).trim(),
  ];
}

export async function generateLotLabelsPDF({
  documentId,
  customerName,
  receptionDate,
  lines,
}) {
  const LABEL_W = 95; 
  const LABEL_H = 65; 
  
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: [LABEL_H, LABEL_W], 
  });

  const validLines = lines?.filter(l => l?.partNumber || l?.numeroParte || l?.description || l?.descripcion) || [];

  for (let i = 0; i < validLines.length; i++) {
    const line = validLines[i];
    const loteId = String(line?.loteId || line?.idLote || `L26-${String(i + 1).padStart(4, '0')}`);

    if (i > 0) {
      doc.addPage([LABEL_H, LABEL_W], "landscape");
    }

    // 1. Fondo y Marco Exterior Negro
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, LABEL_W, LABEL_H, "F");
    
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.6);
    doc.rect(1.5, 1.5, LABEL_W - 3, LABEL_H - 3);

    // 2. Bloque de Encabezado Negro Superior
    doc.setFillColor(0, 0, 0);
    doc.rect(1.5, 1.5, LABEL_W - 3, 16.5, "F");

    const titulo = line?.description || line?.descripcion || "PRODUCTO SIN DESCRIPCIÓN";
    const tituloLineas = splitTitleInTwoLines(titulo, 24);
    
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    
    if (tituloLineas.length === 2) {
      doc.setFontSize(10.5);
      doc.text(tituloLineas[0].toUpperCase(), LABEL_W / 2, 7.5, { align: "center" });
      doc.text(tituloLineas[1].toUpperCase(), LABEL_W / 2, 13.0, { align: "center" });
    } else {
      doc.setFontSize(12);
      doc.text(tituloLineas[0].toUpperCase(), LABEL_W / 2, 11.0, { align: "center" });
    }

    // 3. Renderizado de Datos Izquierdos (Alineación Tabulada)
    doc.setTextColor(0, 0, 0);
    
    const labelX = 5;       
    const valueX = 23;      
    let currentY = 25.5;    
    const stepY = 8.5;      

    const dataRows = [
      { label: "Doc:", val: documentId },
      { label: "Cliente:", val: customerName },
      { label: "Herr:", val: line?.tool || line?.numeroParte || "N/A" },
      { label: "Cant:", val: line?.quantity || line?.cantidad || "1" },
      { label: "Fecha:", val: receptionDate }
    ];

    dataRows.forEach(row => {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11.5);
      doc.text(row.label, labelX, currentY);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(12);
      
      const maxTextWidth = 32; 
      const parsedValue = String(row.val || "—");
      const linesText = doc.splitTextToSize(parsedValue, maxTextWidth);
      
      doc.text(linesText, valueX, currentY);
      currentY += stepY;
    });

    // 4. Sección Derecha: Código QR y Lote con alineación matemática estricta
    const qrDataUrl = await generateQRDataUrl(loteId);
    if (qrDataUrl) {
      const QR_SIZE = 31;                 
      const QR_X = LABEL_W - QR_SIZE - 5; // Margen fijo a la derecha
      const QR_Y = 28.5;                  

      // Dibujar el Código QR
      doc.addImage(qrDataUrl, "PNG", QR_X, QR_Y, QR_SIZE, QR_SIZE);

      // --- CENTRADO GEOMÉTRICO MANUAL DEL LOTE ---
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      
      // 1. Calculamos el punto medio exacto del QR en el lienzo
      const centroQR = QR_X + (QR_SIZE / 2);
      
      // 2. Medimos cuántos milímetros mide el texto del lote en el PDF actual
      const anchoTextoLote = doc.getTextWidth(loteId);
      
      // 3. Restamos la mitad del ancho del texto al punto central para ubicar el X inicial perfecto
      const xInicialLote = centroQR - (anchoTextoLote / 2);
      
      // Imprimimos el texto de manera nativa sin depender del parámetro opcional 'align'
      doc.text(loteId, xInicialLote, QR_Y - 4.5);
    }
  }

  doc.save(`Etiquetas_${documentId}.pdf`);
}