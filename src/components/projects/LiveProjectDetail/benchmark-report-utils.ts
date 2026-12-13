"use client";

import { benchmarkReportTemplate } from "@/components/projects/LiveProjectDetail/templates/benchmark-report-template";

export type BenchmarkRunResponse = {
  id: string;
  projectId: string;
  status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
  concurrency: number;
  totalRequests: number;
  targetUrl: string;
  requestsPerSecond?: number;
  timePerRequestMs?: number;
  transferRateKbytes?: number;
  completeRequests?: number;
  failedRequests?: number;
  p50LatencyMs?: number;
  p80LatencyMs?: number;
  p95LatencyMs?: number;
  p99LatencyMs?: number;
  rawOutput?: string;
  errorMessage?: string;
  createdAt: string;
};

type PdfCommand = string;

type PdfImage = {
  bytes: Uint8Array;
  width: number;
  height: number;
};

type PdfPalette = {
  page: string;
  panel: string;
  panelSoft: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  success: string;
  danger: string;
  codeBg: string;
};

const pdfPalette: PdfPalette = {
  page: "#fbf8f3",
  panel: "#fffdf9",
  panelSoft: "#f7f2ea",
  border: "#e8dfd2",
  text: "#231f1a",
  muted: "#6f675e",
  accent: "#2e4f6b",
  success: "#21a876",
  danger: "#ef4444",
  codeBg: "#f3eee7",
};

export const formatBenchmarkMetric = (value: number | undefined, suffix = "") => (
  typeof value === "number" ? `${value.toFixed(Number.isInteger(value) ? 0 : 2)}${suffix}` : "N/A"
);

const sanitizePdfText = (value: string) => (
  value
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, "?")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
);

const escapePdfString = (value: string) => (
  sanitizePdfText(value).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)")
);

const wrapPdfText = (text: string, maxChars: number) => {
  const words = sanitizePdfText(text).split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if (!word) continue;
    if (word.length > maxChars) {
      if (current) {
        lines.push(current);
        current = "";
      }
      for (let i = 0; i < word.length; i += maxChars) {
        lines.push(word.slice(i, i + maxChars));
      }
      continue;
    }

    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }

  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
};

const hexToRgb = (hex: string) => {
  const normalized = hex.replace("#", "");
  const value = Number.parseInt(normalized, 16);
  return {
    r: ((value >> 16) & 255) / 255,
    g: ((value >> 8) & 255) / 255,
    b: (value & 255) / 255,
  };
};

const colorCommand = (hex: string, mode: "fill" | "stroke" = "fill") => {
  const { r, g, b } = hexToRgb(hex);
  return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} ${mode === "fill" ? "rg" : "RG"}`;
};

const fillRect = (page: PdfCommand[], x: number, y: number, width: number, height: number, color: string) => {
  page.push(`q ${colorCommand(color)} ${x} ${y} ${width} ${height} re f Q`);
};

const strokeRect = (
  page: PdfCommand[],
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
  lineWidth = 1,
) => {
  page.push(`q ${lineWidth} w ${colorCommand(color, "stroke")} ${x} ${y} ${width} ${height} re S Q`);
};

const drawLine = (
  page: PdfCommand[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  lineWidth = 1,
) => {
  page.push(`q ${lineWidth} w ${colorCommand(color, "stroke")} ${x1} ${y1} m ${x2} ${y2} l S Q`);
};

const estimateTextWidth = (text: string, size: number, font: "F1" | "F2") => {
  const weight = font === "F2" ? 0.58 : 0.54;
  return sanitizePdfText(text).length * size * weight;
};

const drawText = (
  page: PdfCommand[],
  text: string,
  x: number,
  y: number,
  options: {
    size?: number;
    color?: string;
    font?: "F1" | "F2";
    align?: "left" | "right";
  } = {},
) => {
  const size = options.size ?? 10;
  const color = options.color ?? pdfPalette.text;
  const font = options.font ?? "F1";
  const drawX = options.align === "right" ? x - estimateTextWidth(text, size, font) : x;
  page.push(`BT /${font} ${size} Tf ${colorCommand(color)} ${drawX.toFixed(2)} ${y} Td (${escapePdfString(text)}) Tj ET`);
};

const drawLogo = (page: PdfCommand[], logo: PdfImage | null, x: number, y: number, width: number, height: number) => {
  if (logo) {
    const logoRatio = logo.width / logo.height;
    const boxRatio = width / height;
    const drawWidth = logoRatio > boxRatio ? width : height * logoRatio;
    const drawHeight = logoRatio > boxRatio ? width / logoRatio : height;
    const drawX = x + (width - drawWidth) / 2;
    const drawY = y + (height - drawHeight) / 2;
    page.push(`q ${drawWidth.toFixed(2)} 0 0 ${drawHeight.toFixed(2)} ${drawX.toFixed(2)} ${drawY.toFixed(2)} cm /Logo Do Q`);
    return;
  }
  drawText(page, "Autonomous A8S", x, y + 8, { size: 12, color: pdfPalette.text, font: "F2" });
};

const drawHeader = (page: PdfCommand[], run: BenchmarkRunResponse, pageNumber: number, logo: PdfImage | null) => {
  const { logo: logoBox, header, page: pageTemplate } = benchmarkReportTemplate;
  fillRect(page, 0, 0, 612, 792, pdfPalette.page);
  drawLogo(page, logo, logoBox.x, logoBox.y, logoBox.width, logoBox.height);
  drawText(page, "Benchmark Report", pageTemplate.marginX, header.titleY, { size: 20, color: pdfPalette.text, font: "F2" });
  drawText(page, `Run ${run.id.split("-")[0]}`, pageTemplate.marginX, header.runY, { size: 8.5, color: pdfPalette.muted });
  drawText(page, new Date(run.createdAt).toLocaleString(), pageTemplate.contentRight, header.dateY, {
    size: 8,
    color: pdfPalette.muted,
    align: "right",
  });
  drawText(page, `Page ${pageNumber}`, pageTemplate.contentRight, header.pageY, {
    size: 8,
    color: pdfPalette.muted,
    align: "right",
  });
  drawLine(page, pageTemplate.marginX, header.dividerY, pageTemplate.contentRight, header.dividerY, pdfPalette.accent, 1.2);
};

const drawMetricCell = (
  page: PdfCommand[],
  x: number,
  y: number,
  width: number,
  label: string,
  value: string,
  accentColor = pdfPalette.accent,
) => {
  const { metrics } = benchmarkReportTemplate;
  drawText(page, label.toUpperCase(), x, y + metrics.labelOffsetY, { size: 7, color: pdfPalette.muted, font: "F2" });
  drawText(page, value, x, y + metrics.valueOffsetY, { size: 15, color: pdfPalette.text, font: "F2" });
  drawLine(page, x, y, x + width, y, accentColor, 1.2);
};

const createPlainSummary = (run: BenchmarkRunResponse) => {
  if (run.status === "FAILED") {
    return "This test did not finish successfully. Check the error or raw output section for the reason.";
  }
  if (run.status === "RUNNING" || run.status === "QUEUED") {
    return "This test is still running. Results may change after it finishes.";
  }

  const rps = run.requestsPerSecond;
  const failed = run.failedRequests || 0;
  const p95 = run.p95LatencyMs;

  if (typeof rps !== "number") {
    return "The test finished, but throughput was not reported by ApacheBench.";
  }

  const reliabilityText = failed === 0
    ? "No failed requests were reported."
    : `${failed} failed request${failed === 1 ? " was" : "s were"} reported.`;
  const latencyText = typeof p95 === "number"
    ? `Most requests completed within about ${p95} ms.`
    : "Latency percentile data was not reported.";

  return `The application handled about ${rps.toFixed(1)} requests per second. ${latencyText} ${reliabilityText}`;
};

const drawKeyValue = (page: PdfCommand[], label: string, value: string, x: number, y: number) => {
  const { details } = benchmarkReportTemplate;
  drawText(page, label, x, y, { size: 8, color: pdfPalette.muted, font: "F2" });
  wrapPdfText(value, 48).slice(0, 2).forEach((line, index) => {
    drawText(page, line, x, y - details.labelToValueGap - index * details.valueLineHeight, { size: 8.2, color: pdfPalette.text });
  });
};

const createMinimalBenchmarkPages = (run: BenchmarkRunResponse, logo: PdfImage | null) => {
  const pages: PdfCommand[][] = [];
  const newPage = () => {
    const page: PdfCommand[] = [];
    pages.push(page);
    drawHeader(page, run, pages.length, logo);
    return page;
  };

  const page = newPage();
  const { details, summary, metrics, latency, page: pageTemplate, rawOutput: rawOutputTemplate } = benchmarkReportTemplate;
  drawKeyValue(page, "Target URL", run.targetUrl, pageTemplate.marginX, details.rowOneY);
  drawKeyValue(page, "Configuration", `${run.concurrency} concurrency / ${run.totalRequests} requests`, details.rightColumnX, details.rowOneY);
  drawKeyValue(page, "Status", run.status, pageTemplate.marginX, details.rowTwoY);
  drawKeyValue(page, "Transfer rate", formatBenchmarkMetric(run.transferRateKbytes, " Kbytes/sec"), details.rightColumnX, details.rowTwoY);

  drawText(page, "What this means", pageTemplate.marginX, summary.titleY, { size: 10.5, color: pdfPalette.text, font: "F2" });
  wrapPdfText(createPlainSummary(run), 98).slice(0, summary.maxLines).forEach((line, index) => {
    drawText(page, line, pageTemplate.marginX, summary.firstLineY - index * summary.lineHeight, { size: 8.2, color: pdfPalette.text });
  });

  drawLine(page, pageTemplate.marginX, metrics.dividerY, pageTemplate.contentRight, metrics.dividerY, pdfPalette.border);
  drawMetricCell(page, metrics.columns[0].x, metrics.y, metrics.columns[0].width, "Speed", formatBenchmarkMetric(run.requestsPerSecond, " rps"));
  drawMetricCell(page, metrics.columns[1].x, metrics.y, metrics.columns[1].width, "Average Wait", formatBenchmarkMetric(run.timePerRequestMs, " ms"), "#f0b400");
  drawMetricCell(page, metrics.columns[2].x, metrics.y, metrics.columns[2].width, "Successful", formatBenchmarkMetric(run.completeRequests), pdfPalette.success);
  drawMetricCell(page, metrics.columns[3].x, metrics.y, metrics.columns[3].width, "Failed", formatBenchmarkMetric(run.failedRequests), pdfPalette.danger);

  drawText(page, "Response Time Breakdown", pageTemplate.marginX, latency.titleY, { size: 11.5, color: pdfPalette.text, font: "F2" });
  drawText(page, "Lower bars mean users waited less time. p95 means 95% of requests were at or below that time.", pageTemplate.marginX, latency.helperY, { size: 8, color: pdfPalette.muted });

  const latencyValues = [
    { label: "p50", value: run.p50LatencyMs || 0 },
    { label: "p80", value: run.p80LatencyMs || 0 },
    { label: "p95", value: run.p95LatencyMs || 0 },
    { label: "p99", value: run.p99LatencyMs || 0 },
  ];
  const maxLatency = Math.max(...latencyValues.map((item) => item.value), 1);
  latencyValues.forEach((item, index) => {
    const x = latency.startX + index * latency.stepX;
    const height = Math.max((item.value / maxLatency) * latency.maxHeight, item.value > 0 ? 5 : 0);
    fillRect(page, x, latency.baseY, latency.barWidth, height, pdfPalette.accent);
    drawText(page, item.label, x + 5, latency.labelY, { size: 8.2, color: pdfPalette.muted, font: "F2" });
    drawText(page, `${item.value || 0}`, x - 2, latency.baseY + height + 7, { size: 7.8, color: pdfPalette.text });
  });
  drawLine(page, pageTemplate.marginX, latency.baseY, pageTemplate.contentRight, latency.baseY, pdfPalette.border);

  const rawOutput = run.rawOutput || run.errorMessage || "No raw output recorded.";
  let rawPage = newPage();
  drawText(rawPage, "Raw Apache Benchmark Output", pageTemplate.marginX, rawOutputTemplate.titleY, { size: 12, color: pdfPalette.text, font: "F2" });
  drawText(rawPage, run.targetUrl, pageTemplate.marginX, rawOutputTemplate.targetY, { size: 8, color: pdfPalette.muted });

  let y = rawOutputTemplate.firstLineY;
  const rawLines = rawOutput
    .split("\n")
    .flatMap((line) => wrapPdfText(line || " ", 90));

  fillRect(rawPage, rawOutputTemplate.boxX, rawOutputTemplate.boxY, rawOutputTemplate.boxWidth, rawOutputTemplate.boxHeight, pdfPalette.codeBg);
  strokeRect(rawPage, rawOutputTemplate.boxX, rawOutputTemplate.boxY, rawOutputTemplate.boxWidth, rawOutputTemplate.boxHeight, pdfPalette.border);

  rawLines.forEach((line) => {
    if (y < 62) {
      rawPage = newPage();
      drawText(rawPage, "Raw Output Continued", pageTemplate.marginX, rawOutputTemplate.titleY, { size: 12, color: pdfPalette.text, font: "F2" });
      fillRect(rawPage, rawOutputTemplate.boxX, rawOutputTemplate.boxY, rawOutputTemplate.boxWidth, rawOutputTemplate.boxHeight, pdfPalette.codeBg);
      strokeRect(rawPage, rawOutputTemplate.boxX, rawOutputTemplate.boxY, rawOutputTemplate.boxWidth, rawOutputTemplate.boxHeight, pdfPalette.border);
      y = rawOutputTemplate.continuedFirstLineY;
    }
    drawText(rawPage, line, 58, y, { size: 8, color: pdfPalette.text });
    y -= rawOutputTemplate.lineHeight;
  });

  return pages;
};

const loadLogoImage = async (): Promise<PdfImage | null> => {
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = "/logo/a8s-cloud-logo.png";
    });
    const width = 368;
    const height = Math.max(1, Math.round((image.naturalHeight / image.naturalWidth) * width));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.fillStyle = "#fbf8f3";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    const [, base64 = ""] = dataUrl.split(",");
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return { bytes, width, height };
  } catch {
    return null;
  }
};

const encodeAscii = (value: string) => new TextEncoder().encode(value);

const concatBytes = (parts: Uint8Array[]) => {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(total);
  let offset = 0;
  parts.forEach((part) => {
    output.set(part, offset);
    offset += part.length;
  });
  return output;
};

const createBenchmarkPdfBlob = async (run: BenchmarkRunResponse) => {
  const pageWidth = benchmarkReportTemplate.page.width;
  const pageHeight = benchmarkReportTemplate.page.height;
  const logo = await loadLogoImage();
  const pages = createMinimalBenchmarkPages(run, logo);

  const objects: Uint8Array[] = [
    encodeAscii("<< /Type /Catalog /Pages 2 0 R >>"),
    new Uint8Array(),
  ];
  const pageRefs: string[] = [];
  const pageObjectStart = 3;
  const contentObjectStart = pageObjectStart + pages.length;
  const fontRegularObject = contentObjectStart + pages.length;
  const fontBoldObject = fontRegularObject + 1;
  const logoObject = logo ? fontBoldObject + 1 : null;

  pages.forEach((_, index) => {
    pageRefs.push(`${pageObjectStart + index} 0 R`);
  });
  objects[1] = encodeAscii(`<< /Type /Pages /Kids [${pageRefs.join(" ")}] /Count ${pages.length} >>`);

  pages.forEach((_, index) => {
    const xObject = logoObject ? ` /XObject << /Logo ${logoObject} 0 R >>` : "";
    objects.push(encodeAscii(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${fontRegularObject} 0 R /F2 ${fontBoldObject} 0 R >>${xObject} >> /Contents ${contentObjectStart + index} 0 R >>`));
  });

  pages.forEach((commands) => {
    const stream = commands.join("\n");
    objects.push(encodeAscii(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`));
  });

  objects.push(encodeAscii("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"));
  objects.push(encodeAscii("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"));

  if (logo) {
    objects.push(concatBytes([
      encodeAscii(`<< /Type /XObject /Subtype /Image /Width ${logo.width} /Height ${logo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.bytes.length} >>\nstream\n`),
      logo.bytes,
      encodeAscii("\nendstream"),
    ]));
  }

  const chunks: Uint8Array[] = [encodeAscii("%PDF-1.4\n")];
  const offsets = [0];
  objects.forEach((object, index) => {
    const currentLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    offsets.push(currentLength);
    chunks.push(encodeAscii(`${index + 1} 0 obj\n`), object, encodeAscii("\nendobj\n"));
  });

  const xrefOffset = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    xref += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  chunks.push(encodeAscii(xref));

  return new Blob([concatBytes(chunks)], { type: "application/pdf" });
};

export const downloadBenchmarkReport = async (run: BenchmarkRunResponse) => {
  const blob = await createBenchmarkPdfBlob(run);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `benchmark-report-${run.id.split("-")[0]}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};
