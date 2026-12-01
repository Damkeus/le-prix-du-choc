// Convertit docs/jury/DOSSIER_JURY.md en .docx stylé (DA « Le prix du choc » adaptée à l'impression : blanc, braise, serif).
// Repris du générateur d'Orium Lab ; ajoute les images Markdown ![légende](fichier.png).
// Usage : pnpm dossier | pnpm guide
//   node scripts/build_dossier_docx.js <dossier.md> <image-couverture.png> <sortie.docx> [--subtitle=…] [--footer=…]
const fs = require("fs");
const path = require("path");
const {
  AlignmentType, BorderStyle, Document, ExternalHyperlink, Footer, HeadingLevel, ImageRun, LevelFormat,
  PageBreak, PageNumber, Packer, Paragraph, ShadingType, Table, TableCell, TableOfContents, TableRow,
  TextRun, WidthType,
} = require("docx");

const [, , mdPath, coverPath, outPath, ...flags] = process.argv;
const option = (name, fallback) => flags.find((f) => f.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const SUBTITLE = option("subtitle", "Dossier de conception · choix, méthode, résultats et limites");
const FOOTER = option("footer", "Dossier jury");
const md = fs.readFileSync(mdPath, "utf-8");

const GOLD = "A8501A"; // braise profonde (lisible à l'impression)
const GOLD_SOFT = "F4A259"; // braise, accent du dashboard
const INK = "1B1B2A";
const MUTED = "6B6880";
const CALLOUT_FILL = "FBF1E8";
const HEADER_FILL = "F6E3D2";
const BODY_FONT = "Calibri";
const SERIF = "Georgia";
const MONO = "Consolas";
const CONTENT_WIDTH = 11906 - 2 * 1300; // A4, marges 1300 dxa

const FORMULAS = [];
const MD_DIR = path.dirname(mdPath);
const MAX_IMAGE_WIDTH = 600; // px dans Word (largeur utile A4)
const MAX_IMAGE_HEIGHT = 820;

/** Dimensions d'un PNG lues dans l'en-tête IHDR (pas de dépendance). */
function pngSize(buf) {
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

/** ![légende](fichier.png) -> image centrée, proportions conservées, légende en italique dessous. */
function figure(alt, file) {
  const data = fs.readFileSync(path.join(MD_DIR, file));
  const { width, height } = pngSize(data);
  const scale = Math.min(MAX_IMAGE_WIDTH / width, MAX_IMAGE_HEIGHT / height);
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 160, after: 60 }, children: [
      new ImageRun({ type: "png", data, transformation: { width: Math.round(width * scale), height: Math.round(height * scale) },
        altText: { title: alt, description: alt, name: path.basename(file) } }),
    ] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: alt, italics: true, size: 18, color: MUTED, font: BODY_FONT })] }),
  ];
}

/** Texte inline Markdown -> runs (gras, italique, code, liens). */
function inline(text, base = {}) {
  const runs = [];
  const re = /(\*\*([^*]+)\*\*)|(\*([^*]+)\*)|(`([^`]+)`)|(\[([^\]]+)\]\(([^)]+)\))/g;
  let last = 0;
  let m;
  const push = (t, extra = {}) => t && runs.push(new TextRun({ text: t, font: BODY_FONT, color: INK, ...base, ...extra }));
  while ((m = re.exec(text))) {
    push(text.slice(last, m.index));
    if (m[2]) runs.push(...inline(m[2], { ...base, bold: true }));
    else if (m[4]) runs.push(...inline(m[4], { ...base, italics: true }));
    else if (m[6]) push(m[6], { font: MONO, size: 18, color: GOLD });
    else if (m[8]) {
      const url = m[9];
      if (/^https?:/.test(url)) {
        runs.push(new ExternalHyperlink({ link: url, children: [new TextRun({ text: m[8], font: BODY_FONT, color: GOLD, underline: {}, ...base })] }));
      } else push(m[8], { color: GOLD });
    }
    last = re.lastIndex;
  }
  push(text.slice(last));
  return runs;
}

function para(text, opts = {}) {
  return new Paragraph({ children: inline(text, opts.run), spacing: { after: 120, line: 300 }, ...opts.paragraph });
}

function tableFrom(lines) {
  const rows = lines
    .filter((l) => !/^\|\s*-/.test(l))
    .map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
  const cols = rows[0].length;
  const weights = Array.from({ length: cols }, (_, i) => Math.max(6, ...rows.map((r) => Math.min(48, (r[i] || "").length))));
  const total = weights.reduce((a, b) => a + b, 0);
  const widths = weights.map((w) => Math.floor((w / total) * CONTENT_WIDTH));
  widths[cols - 1] += CONTENT_WIDTH - widths.reduce((a, b) => a + b, 0);
  const border = { style: BorderStyle.SINGLE, size: 4, color: "E2D9C6" };
  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: widths,
    rows: rows.map((r, ri) =>
      new TableRow({
        tableHeader: ri === 0,
        children: widths.map((w, ci) =>
          new TableCell({
            width: { size: w, type: WidthType.DXA },
            shading: ri === 0 ? { type: ShadingType.CLEAR, fill: HEADER_FILL, color: "auto" } : undefined,
            margins: { top: 60, bottom: 60, left: 100, right: 100 },
            borders: { top: border, bottom: border, left: border, right: border },
            children: [new Paragraph({ children: inline(r[ci] || "", { size: 18, bold: ri === 0 }), spacing: { after: 0, line: 260 } })],
          }),
        ),
      }),
    ),
  });
}

function callout(text) {
  return new Paragraph({
    children: inline(text.replace(/^>\s?/, ""), { color: INK }),
    shading: { type: ShadingType.CLEAR, fill: CALLOUT_FILL, color: "auto" },
    border: { left: { style: BorderStyle.SINGLE, size: 24, color: GOLD_SOFT, space: 8 } },
    indent: { left: 200 },
    spacing: { before: 160, after: 200, line: 300 },
  });
}

function body() {
  const out = [];
  const lines = md.split("\n");
  let i = 0;
  let formulaIndex = 0;
  let skippedHeader = false;
  let firstHeading = true;
  let listInstance = 0;
  let previousWasNumbered = false;
  while (i < lines.length) {
    const line = lines[i];
    if (!skippedHeader) {
      // L'en-tête du Markdown (titre + chapeau) est remplacé par la couverture
      if (line.startsWith("## ")) skippedHeader = true;
      else { i++; continue; }
    }
    if (/^---\s*$/.test(line) || line.trim() === "") { i++; continue; }
    if (!/^(\s*)\d+\. /.test(line)) previousWasNumbered = false;
    const plain = (t) => t.replace(/\*\*|\*|`/g, "");
    if (line.startsWith("## ")) {
      out.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: firstHeading, children: [new TextRun(plain(line.slice(3)))] }));
      firstHeading = false; i++; continue;
    }
    if (line.startsWith("### ")) { out.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(plain(line.slice(4)))] })); i++; continue; }
    if (line.startsWith("$$")) {
      out.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120, after: 200 },
        children: [new TextRun({ text: FORMULAS[formulaIndex++] || line, font: "Cambria Math", size: 22, italics: true, color: INK })],
      }));
      i++;
      continue;
    }
    if (line.startsWith("```")) {
      const block = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) block.push(lines[i++]);
      i++;
      for (const b of block) {
        out.push(new Paragraph({
          children: [new TextRun({ text: b || " ", font: MONO, size: 16, color: INK })],
          shading: { type: ShadingType.CLEAR, fill: "F4F3F7", color: "auto" },
          spacing: { after: 0, line: 240 },
        }));
      }
      out.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
      continue;
    }
    if (line.startsWith("|")) {
      const block = [];
      while (i < lines.length && lines[i].startsWith("|")) block.push(lines[i++]);
      out.push(tableFrom(block));
      out.push(new Paragraph({ spacing: { after: 160 }, children: [] }));
      continue;
    }
    if (line.startsWith(">")) { out.push(callout(line)); i++; continue; }
    const img = line.match(/^!\[([^\]]*)\]\(([^)]+)\)\s*$/);
    if (img) { out.push(...figure(img[1], img[2])); i++; continue; }
    const bullet = line.match(/^(\s*)- (.*)$/);
    if (bullet) {
      out.push(new Paragraph({ numbering: { reference: "bullets", level: bullet[1].length >= 2 ? 1 : 0 }, children: inline(bullet[2]), spacing: { after: 80, line: 290 } }));
      i++;
      continue;
    }
    const numbered = line.match(/^(\s*)\d+\. (.*)$/);
    if (numbered) {
      if (!previousWasNumbered) listInstance++;
      previousWasNumbered = true;
      out.push(new Paragraph({ numbering: { reference: "numbers", level: 0, instance: listInstance }, children: inline(numbered[2]), spacing: { after: 80, line: 290 } }));
      i++;
      continue;
    }
    out.push(para(line));
    i++;
  }
  return out;
}

function cover() {
  const image = fs.readFileSync(coverPath);
  const rule = new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: GOLD_SOFT, space: 4 } }, spacing: { after: 360 }, children: [] });
  return [
    new Paragraph({ spacing: { before: 1200, after: 120 }, children: [new TextRun({ text: "PROJET DE FIN DE BOOTCAMP DATA · LE WAGON", font: BODY_FONT, size: 18, color: GOLD, characterSpacing: 60 })] }),
    new Paragraph({ spacing: { after: 120 }, children: [
      new TextRun({ text: "Le prix ", font: SERIF, size: 96, color: INK }),
      new TextRun({ text: "du choc", font: SERIF, size: 96, italics: true, color: GOLD }),
    ] }),
    new Paragraph({ spacing: { after: 240 }, children: [new TextRun({ text: SUBTITLE, font: SERIF, size: 30, color: MUTED })] }),
    rule,
    new Paragraph({ spacing: { after: 480, line: 320 }, children: [
      new TextRun({ text: "Entre 2021 et 2024, la dépendance énergétique des pays européens à la Russie explique-t-elle l'ampleur et la durée de la hausse des prix, et les aides publiques ont-elles protégé le pouvoir d'achat ?", font: SERIF, size: 26, italics: true, color: INK }),
    ] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 480 }, children: [
      new ImageRun({ type: "png", data: image, transformation: { width: 600, height: 338 }, altText: { title: "Même choc, deux factures", description: "Prix de l'électricité au détail, Espagne et France, image clé de la vidéo", name: "frame-video" } }),
    ] }),
    para("**Auteur :** Dylan Prochette", { run: { size: 20 } }),
    para("**Données :** Eurostat, Banque mondiale, BCE, INSEE, Ember, Bruegel, Kiel Institute (données publiques)", { run: { size: 20 } }),
    para("**Vidéo :** docs/jury/prix-du-choc-pitch.mp4 (53 s, voix off)", { run: { size: 20 } }),
    para(`**Version :** ${new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}`, { run: { size: 20 } }),
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({ spacing: { after: 240 }, children: [new TextRun({ text: "Sommaire", font: SERIF, size: 36, color: INK })] }),
    new TableOfContents("Sommaire", { hyperlink: true, headingStyleRange: "1-2" }),
  ];
}

const doc = new Document({
  creator: "Dylan Prochette",
  title: `Le prix du choc · ${FOOTER}`,
  description: "Projet de fin de bootcamp data (Le Wagon)",
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: BODY_FONT, size: 22, color: INK } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: SERIF, size: 36, color: INK },
        paragraph: { spacing: { before: 480, after: 160 }, keepNext: true, outlineLevel: 0,
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: GOLD_SOFT, space: 6 } } } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: SERIF, size: 26, color: GOLD, italics: true },
        paragraph: { spacing: { before: 320, after: 120 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: {
    config: [
      { reference: "bullets", levels: [
        { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 280 } }, run: { color: GOLD_SOFT } } },
        { level: 1, format: LevelFormat.BULLET, text: "–", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1000, hanging: 280 } } } },
      ] },
      { reference: "numbers", levels: [
        { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 320 } }, run: { color: GOLD, bold: true } } },
      ] },
    ],
  },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1300, left: 1300, right: 1300 } } },
    footers: {
      default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
        new TextRun({ text: `Le prix du choc · ${FOOTER} · `, font: BODY_FONT, size: 16, color: MUTED }),
        new TextRun({ children: [PageNumber.CURRENT], font: BODY_FONT, size: 16, color: GOLD }),
      ] })] }),
    },
    children: [...cover(), ...body()],
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(outPath, buf);
  console.log(`-> ${outPath} (${(buf.length / 1024).toFixed(0)} Ko)`);
});
