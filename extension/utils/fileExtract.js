// utils/fileExtract.js — extract plain text from common file types in the popup.
// Pure-JS, no external libraries. Uses the browser-native DecompressionStream
// (available in MV3 Chrome) to read DOCX (which is a ZIP of XML).
//
// Supported:
//   .txt .md .markdown .csv .tsv .json .log .html .xml  → read as text
//   .docx                                                → unzip + parse word/document.xml
//   .pdf                                                 → best-effort regex over raw bytes
//   images (.png .jpg .jpeg .gif .webp)                  → not extracted, returns a placeholder
//
// Each extractor returns { ok, text, note } so the caller can attach a clear
// message to the upgraded prompt even when extraction is partial.

// Per-file size cap. Above this, we skip extraction and just keep metadata.
const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB

const FileExtract = {
  MAX_FILE_BYTES,

  /** Read a list of File objects and return enriched attachment records. */
  async extractAll(files) {
    const out = [];
    for (const f of files) {
      try {
        out.push(await FileExtract.extractOne(f));
      } catch (err) {
        out.push({
          name: f.name, type: f.type, size: f.size, ok: false, text: "",
          kind: "binary", file: f,
          note: "Could not read file: " + (err && err.message ? err.message : String(err)),
        });
      }
    }
    return out;
  },

  /**
   * Returns an attachment record:
   *   { name, type, size, ok, text, note,
   *     kind: 'text' | 'image' | 'binary',
   *     file: File,           // preserved in popup memory
   *     dataUrl?: string,     // present for images (used as thumbnail) }
   */
  async extractOne(file) {
    const name = file.name || "untitled";
    const lower = name.toLowerCase();
    const base = { name, type: file.type, size: file.size, file };

    // Size guard — friendly message, still keep the file object so the user can
    // see it in the list and remove it.
    if (file.size > MAX_FILE_BYTES) {
      const isImage = (file.type || "").startsWith("image/");
      return { ...base, ok: false, text: "",
        kind: isImage ? "image" : "binary",
        note: `File is too large (${_humanSize(file.size)}). Max ${_humanSize(MAX_FILE_BYTES)}. Remove it or attach a smaller version.` };
    }

    // Images — keep the file + a data URL for thumbnail. No OCR.
    if ((file.type && file.type.startsWith("image/")) ||
        /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(lower)) {
      let dataUrl = "";
      try {
        if (typeof ScreenshotUtils !== "undefined") {
          dataUrl = await ScreenshotUtils.fileToDataUrl(file);
        }
      } catch { /* ignore */ }
      return { ...base, ok: true, text: "", kind: "image", dataUrl,
        note: "Image attached. Reference will be added to the prompt; attach the image manually in the AI chat if needed." };
    }

    // Plain-text-ish formats
    if (/\.(txt|md|markdown|csv|tsv|json|log|html?|xml|js|ts|py|rb|go|java|c|cpp|h|css|yml|yaml)$/i.test(lower)) {
      const text = await file.text();
      return { ...base, ok: true, text: text || "", kind: "text", note: "" };
    }

    // DOCX
    if (lower.endsWith(".docx")) {
      const text = await _extractDocxText(file);
      return { ...base, ok: !!text, text: text || "", kind: "text",
        note: text ? "" : "DOCX appeared empty — the file may be image-only." };
    }

    // PDF — best-effort, no full parser
    if (lower.endsWith(".pdf")) {
      const text = await _extractPdfTextBestEffort(file);
      if (text && text.trim().length > 40) {
        return { ...base, ok: true, text, kind: "text",
          note: "PDF text extracted with a best-effort reader. If important details are missing, paste the text manually." };
      }
      return { ...base, ok: false, text: "", kind: "binary",
        note: "Could not extract text from this PDF (it may be scanned or image-based). Open the PDF, copy the text, and paste it into the prompt or save it as .txt/.docx." };
    }

    // Unknown — try as text, fall back to placeholder
    try {
      const text = await file.text();
      if (text && /[\x09\x0A\x0D\x20-\x7E]/.test(text.slice(0, 500))) {
        return { ...base, ok: true, text, kind: "text", note: "Read as plain text (unknown extension)." };
      }
    } catch { /* ignore */ }
    return { ...base, ok: false, text: "", kind: "binary",
      note: "Unsupported file type. Supported: .txt .md .csv .json .docx .pdf (text-based) and common images." };
  },

  /**
   * Build a single string suitable for appending to the upgraded prompt.
   * Truncates extracted text to a sensible length so we don't blow past
   * AI context limits. Images/binaries get a clear reference line.
   */
  buildAttachmentBlock(extractedList, perFileMax) {
    const cap = perFileMax || 8000;
    if (!extractedList || !extractedList.length) return "";
    const sections = ["ATTACHED FILES & SCREENSHOTS:"];
    for (const f of extractedList) {
      const sizeStr = f.size ? ` (${_humanSize(f.size)})` : "";
      const kindLabel =
        f.kind === "image"  ? "Image"     :
        f.kind === "binary" ? "File"      :
                              "Text file";
      const header = `\n--- ${kindLabel}: ${f.name}${sizeStr} ---`;
      let body;
      if (f.kind === "text" && f.ok && f.text) {
        const trimmed = f.text.length > cap
          ? f.text.slice(0, cap) + `\n\n[…truncated, ${f.text.length - cap} more characters not included]`
          : f.text;
        body = trimmed;
      } else if (f.kind === "image") {
        body = `[Attached image: ${f.name}. Use this visual as context. ` +
               (f.note ? `Note: ${f.note}` : "") + `]`;
      } else {
        body = `[${f.note || "No text extracted."}]`;
      }
      sections.push(header + "\n" + body);
    }
    sections.push(
      "\nWhen answering, use the attached file contents above as primary source material. " +
      "For attached images/screenshots, refer to them by filename and ask the user for clarification " +
      "if you need details that aren't visible in the prompt."
    );
    return sections.join("\n");
  },
};

/* ------------------------------------------------------------------ */
/*  DOCX                                                              */
/* ------------------------------------------------------------------ */

async function _extractDocxText(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const entries = _readZipEntries(buf);
  const doc = entries.find((e) => e.name === "word/document.xml");
  if (!doc) return "";
  const xmlBytes = await _inflateEntry(buf, doc);
  const xml = new TextDecoder("utf-8").decode(xmlBytes);
  // Pull text out of <w:t>…</w:t> elements; treat </w:p> as a paragraph break.
  const paraSplit = xml.replace(/<\/w:p>/g, "\n");
  const matches = paraSplit.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g) || [];
  const text = matches
    .map((m) => m.replace(/<[^>]+>/g, ""))
    .join("")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)));
  // Restore paragraph breaks we hinted at above
  // (simple approach — not perfect but readable)
  return text.replace(/\n{3,}/g, "\n\n").trim();
}

/** Minimal ZIP central-directory parser. Returns [{name, offset, compMethod, compSize, uncompSize}]. */
function _readZipEntries(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // Find End of Central Directory record (signature 0x06054b50) by scanning back
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("ZIP end-of-central-directory not found");
  const cdSize   = dv.getUint32(eocd + 12, true);
  const cdOffset = dv.getUint32(eocd + 16, true);
  const entries = [];
  let p = cdOffset;
  const cdEnd = cdOffset + cdSize;
  while (p < cdEnd) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const compMethod = dv.getUint16(p + 10, true);
    const compSize   = dv.getUint32(p + 20, true);
    const uncompSize = dv.getUint32(p + 24, true);
    const nameLen    = dv.getUint16(p + 28, true);
    const extraLen   = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    const localHdr   = dv.getUint32(p + 42, true);
    const name = new TextDecoder("utf-8").decode(bytes.subarray(p + 46, p + 46 + nameLen));
    entries.push({ name, compMethod, compSize, uncompSize, localHdr });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

async function _inflateEntry(bytes, entry) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const lh = entry.localHdr;
  if (dv.getUint32(lh, true) !== 0x04034b50) throw new Error("Bad local header");
  const nameLen  = dv.getUint16(lh + 26, true);
  const extraLen = dv.getUint16(lh + 28, true);
  const dataStart = lh + 30 + nameLen + extraLen;
  const compressed = bytes.subarray(dataStart, dataStart + entry.compSize);
  if (entry.compMethod === 0) return compressed; // stored
  if (entry.compMethod !== 8)
    throw new Error("Unsupported ZIP compression method: " + entry.compMethod);
  // DEFLATE — use native DecompressionStream
  if (typeof DecompressionStream === "undefined") {
    throw new Error("DecompressionStream not available in this browser");
  }
  const ds = new DecompressionStream("deflate-raw");
  const stream = new Blob([compressed]).stream().pipeThrough(ds);
  const out = await new Response(stream).arrayBuffer();
  return new Uint8Array(out);
}

/* ------------------------------------------------------------------ */
/*  PDF — best effort                                                 */
/* ------------------------------------------------------------------ */

async function _extractPdfTextBestEffort(file) {
  // Decompress FlateDecode streams if present, then pull (text) literals out
  // of content streams. Works for many simple PDFs (digital exports), fails
  // for image-only or heavily-encoded ones — that's expected.
  const bytes = new Uint8Array(await file.arrayBuffer());
  const raw = _bytesToLatin1(bytes);

  let collected = "";
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let m;
  while ((m = streamRegex.exec(raw))) {
    const streamData = m[1];
    // Try to decompress as deflate; if it fails, treat as plaintext.
    let decoded = "";
    try {
      const compBytes = _latin1ToBytes(streamData);
      // PDF FlateDecode uses zlib (with header). Try zlib first.
      decoded = await _tryInflate(compBytes, "deflate") ||
                await _tryInflate(compBytes, "deflate-raw") ||
                streamData;
    } catch {
      decoded = streamData;
    }
    collected += "\n" + _extractPdfTextLiterals(decoded);
  }
  // Also scan outside streams (some PDFs leave text uncompressed)
  collected += "\n" + _extractPdfTextLiterals(raw);
  return _cleanupPdfText(collected);
}

async function _tryInflate(bytes, format) {
  try {
    if (typeof DecompressionStream === "undefined") return "";
    const ds = new DecompressionStream(format);
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    const buf = await new Response(stream).arrayBuffer();
    return _bytesToLatin1(new Uint8Array(buf));
  } catch { return ""; }
}

function _extractPdfTextLiterals(s) {
  // Match (...) text literals, handling escaped parens.
  const out = [];
  const re = /\(((?:\\.|[^()\\])*)\)/g;
  let m;
  while ((m = re.exec(s))) {
    let chunk = m[1]
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t")
      .replace(/\\\(/g, "(")
      .replace(/\\\)/g, ")")
      .replace(/\\\\/g, "\\");
    out.push(chunk);
  }
  return out.join(" ");
}

function _cleanupPdfText(s) {
  return s
    .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\uFFFF]+/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* ------------------------------------------------------------------ */
/*  helpers                                                           */
/* ------------------------------------------------------------------ */

function _bytesToLatin1(bytes) {
  let s = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
  }
  return s;
}
function _latin1ToBytes(str) {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
  return out;
}
function _humanSize(n) {
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
  return (n / (1024 * 1024)).toFixed(1) + " MB";
}
