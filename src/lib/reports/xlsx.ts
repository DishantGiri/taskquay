import { REPORT_COLUMNS, WHY_LABEL, type MonthlyReportRow } from "./monthly-types";

/* A small .xlsx writer: the file is a zip of XML parts. One styled sheet is all the report needs. */

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (const byte of data) c = CRC_TABLE[(c ^ byte) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function zip(files: Record<string, string>): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = Buffer.from(text, "utf8");
    const path = Buffer.from(name, "utf8");
    const meta = Buffer.alloc(26);
    meta.writeUInt16LE(20, 0);
    meta.writeUInt16LE(0x0800, 2); // UTF-8 names
    meta.writeUInt16LE(0, 4); // stored
    meta.writeUInt16LE(0, 6);
    meta.writeUInt16LE(0x21, 8); // 1980-01-01
    meta.writeUInt32LE(crc32(data), 10);
    meta.writeUInt32LE(data.length, 14);
    meta.writeUInt32LE(data.length, 18);
    meta.writeUInt16LE(path.length, 22);
    const local = Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), meta, path, data]);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(offset, 10);
    centrals.push(Buffer.concat([Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), meta, tail, path]));
    locals.push(local);
    offset += local.length;
  }
  const central = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(centrals.length, 8);
  end.writeUInt16LE(centrals.length, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, central, end]);
}

const xml = (s: string) =>
  s
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const COLS = "ABCDEFG";
/** Always text, so nothing a person types can run as a formula. */
const cell = (ref: string, text: string | number, style: number) =>
  typeof text === "number"
    ? `<c r="${ref}" s="${style}"><v>${text}</v></c>`
    : `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xml(text)}</t></is></c>`;

/** Rows tall enough for wrapped text, since Excel does not grow them on open. */
const linesNeeded = (text: string, width: number) =>
  text.split("\n").reduce((n, line) => n + Math.max(1, Math.ceil(line.length / (width * 1.05))), 0);
const rowHeight = (lines: number) => Math.min(409, Math.max(30, lines * 14 + 10));

export function reportToXlsx(report: { title: string; rows: MonthlyReportRow[]; why: string }): Buffer {
  const last = report.rows.length + 4;
  const totalWidth = REPORT_COLUMNS.reduce((n, c) => n + c.width, 0);
  const body = report.rows
    .map((row, i) => {
      const r = i + 4;
      const lines = Math.max(...REPORT_COLUMNS.map((c) => linesNeeded(row[c.key], c.width)));
      const cells = REPORT_COLUMNS.map((c, j) => cell(`${COLS[j + 1]}${r}`, row[c.key], c.key === "impact" ? 5 : 4));
      return `<row r="${r}" ht="${rowHeight(lines)}" customHeight="1">${cell(`A${r}`, i + 1, 3)}${cells.join("")}</row>`;
    })
    .join("");
  const blanks = [...COLS.slice(2)].map((c) => `<c r="${c}${last}" s="4"/>`).join("");

  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="16" customWidth="1"/>${REPORT_COLUMNS.map((c, i) => `<col min="${i + 2}" max="${i + 2}" width="${c.width}" customWidth="1"/>`).join("")}</cols><sheetData><row r="1" ht="28" customHeight="1">${cell("A1", report.title, 1)}</row><row r="3" ht="26" customHeight="1">${cell("A3", "S.N", 2)}${REPORT_COLUMNS.map((c, i) => cell(`${COLS[i + 1]}3`, c.label, 2)).join("")}</row>${body}<row r="${last}" ht="${Math.max(62, rowHeight(linesNeeded(report.why, totalWidth)))}" customHeight="1">${cell(`A${last}`, WHY_LABEL, 6)}${cell(`B${last}`, report.why, 4)}${blanks}</row></sheetData><mergeCells count="2"><mergeCell ref="A1:G1"/><mergeCell ref="B${last}:G${last}"/></mergeCells><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup orientation="landscape" fitToHeight="0"/></worksheet>`;

  const font = (extra: string) => `<font>${extra}<name val="Calibri"/></font>`;
  const fill = (rgb: string) => `<fill><patternFill patternType="solid"><fgColor rgb="${rgb}"/><bgColor indexed="64"/></patternFill></fill>`;
  const edge = (side: string) => `<${side} style="thin"><color rgb="FFC9D1DC"/></${side}>`;
  const xf = (fontId: number, fillId: number, borderId: number, horizontal: string, vertical: string) =>
    `<xf numFmtId="0" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${horizontal}" vertical="${vertical}" wrapText="1"/></xf>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="5">${font('<sz val="10"/>')}${font('<b/><sz val="15"/><color rgb="FF1F3A5F"/>')}${font('<b/><sz val="11"/><color rgb="FFFFFFFF"/>')}${font('<b/><sz val="10"/>')}${font('<b/><sz val="10"/><color rgb="FF1E5631"/>')}</fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill("FF2E75B6")}${fill("FFEFFCF3")}${fill("FFE3EDF7")}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${["left", "right", "top", "bottom"].map(edge).join("")}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${xf(1, 0, 0, "left", "center")}${xf(2, 2, 1, "center", "center")}${xf(3, 0, 1, "center", "top")}${xf(0, 0, 1, "left", "top")}${xf(4, 3, 1, "left", "top")}${xf(3, 4, 1, "center", "center")}</cellXfs></styleSheet>`;

  return zip({
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Monthly Report" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/worksheets/sheet1.xml": sheet,
    "xl/styles.xml": styles,
  });
}
