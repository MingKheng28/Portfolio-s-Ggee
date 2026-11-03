import "server-only";
import { encodeCode128B } from "../shared/code128";

export type LanyardCardContent = {
  institutionName: string;
  cardLabel: string;
  holderName: string;
  facultyName: string;
  programName: string;
  studentCode: string;
  academicYear: string;
};

function escapeXml(value: string) {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
  })[character]!);
}

function cardImage(
  dataUri: string | null,
  { x, y, width, height, clip, contain = false }: { x: number; y: number; width: number; height: number; clip?: string; contain?: boolean }
) {
  if (!dataUri) return "";
  const clipping = clip ? `clip-path="url(#${clip})"` : "";
  const fit = contain ? "xMidYMid meet" : "xMidYMid slice";
  return `<image href="${dataUri}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="${fit}" ${clipping}/>`;
}

function text(value: string, fallback: string) {
  return escapeXml((value.trim() || fallback).toUpperCase());
}

function facultyLines(value: string) {
  const words = (value.trim() || "TÊN KHOA").toUpperCase().split(/\s+/);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    if (line && `${line} ${word}`.length > 11) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }

  if (line) lines.push(line);
  if (lines.length > 2) lines.splice(1, lines.length - 2, lines.slice(1).join(" "));
  return lines;
}

function wordmark(institution: string) {
  const raw = institution.trim() || "VAN LANG UNIVERSITY";
  const university = /\s+UNIVERSITY$/i.test(raw);
  return {
    primary: escapeXml((university ? raw.replace(/\s+UNIVERSITY$/i, "") : raw).toUpperCase()),
    secondary: university ? "UNIVERSITY" : ""
  };
}

function sideBarcode(value: string) {
  const barcode = encodeCode128B(value);
  const area = { x: 510, y: 178, width: 120, height: 644 };
  const moduleWidth = Math.min(3.4, (area.height - 24) / barcode.moduleCount);
  const barcodeLength = barcode.moduleCount * moduleWidth;
  const yOffset = (area.height - barcodeLength) / 2;
  const barHeight = area.width - 48;
  const originX = area.x + area.width / 2 - barHeight / 2;
  const originY = area.y + yOffset + barcodeLength;
  const bars = barcode.bars.map(({ x, width }) =>
    `<rect x="${x * moduleWidth}" y="0" width="${width * moduleWidth}" height="${barHeight}"/>`
  ).join("");

  return `<g transform="translate(${originX} ${originY}) rotate(-90)" fill="#24282d">
    <rect x="0" y="-6" width="${barcodeLength}" height="${barHeight + 12}" rx="4" fill="#fff"/>
    ${bars}
  </g>`;
}

function backBarcode(value: string) {
  const barcode = encodeCode128B(value);
  const area = { x: 32, y: 844, width: 440, height: 104 };
  const moduleWidth = Math.min(2.7, (area.width - 24) / barcode.moduleCount);
  const barcodeLength = barcode.moduleCount * moduleWidth;
  const xOffset = (area.width - barcodeLength) / 2;
  const bars = barcode.bars.map(({ x, width }) =>
    `<rect x="${area.x + xOffset + x * moduleWidth}" y="${area.y + 8}" width="${width * moduleWidth}" height="58"/>`
  ).join("");

  return `<g fill="#24282d">
    <rect x="${area.x}" y="${area.y}" width="${area.width}" height="${area.height}" rx="7" fill="#fff"/>
    ${bars}
    <text x="${area.x + area.width / 2}" y="${area.y + 88}" fill="#353a40" font-size="13" font-weight="600" text-anchor="middle" letter-spacing="1" font-family="Arial, Helvetica, sans-serif">${escapeXml(barcode.value)}</text>
  </g>`;
}

export function buildLanyardCardSvg(content: LanyardCardContent, face: "front" | "back", portrait: string | null, logo: string | null, officialLogo: string | null = null, officialCrest: string | null = null) {
  const institution = (content.institutionName.trim() || "VAN LANG UNIVERSITY").toUpperCase();
  const institutionSafe = escapeXml(institution);
  const brand = wordmark(institution);
  const useOfficialLockup = Boolean(officialLogo && !logo && /^VAN LANG(?:\s+UNIVERSITY)?$/i.test(institution));
  const label = text(content.cardLabel, "STUDENT CARD");
  const holder = text(content.holderName, "TÊN CỦA BẠN");
  const faculty = facultyLines(content.facultyName);
  const program = text(content.programName, "NGÀNH");
  const barcodeValue = content.studentCode.trim() || "VLU-PORTFOLIO-26";
  const code = text(barcodeValue, "MÃ SINH VIÊN");
  const year = text(content.academicYear, "NIÊN KHÓA");
  const emblem = logo
    ? `<rect x="30" y="27" width="62" height="65" rx="13" fill="#fff"/>${cardImage(logo, { x: 39, y: 34, width: 44, height: 51, contain: true })}`
    : `<path d="M32 29h58l-3 37c-1 15-12 25-26 33-14-8-25-18-26-33z" fill="#fff"/><path d="M43 42h36v5H43zm3 13h9l9 12 9-12h9L64 82z" fill="#f30d43"/>`;
  const brandText = `<text x="105" y="64" fill="#fff" font-size="25" font-weight="700" letter-spacing="2.4" font-family="Arial, Helvetica, sans-serif">${brand.primary}</text>
    ${brand.secondary ? `<text x="106" y="87" fill="#fff" font-size="12" font-weight="700" letter-spacing="4" font-family="Arial, Helvetica, sans-serif">${brand.secondary}</text>` : ""}`;
  const photo = portrait
    ? cardImage(portrait, { x: 20, y: 96, width: 475, height: 454, contain: true })
    : `<circle cx="258" cy="238" r="65" fill="#c68168"/>
      <path d="M119 552c13-133 61-204 139-204s126 71 139 204z" fill="#d9d0cc"/>`;
  const brandMarkup = useOfficialLockup
    ? `<image href="${officialLogo}" x="20" y="22" width="205" height="60" preserveAspectRatio="xMidYMid meet" filter="url(#white-mark)"/>`
    : `${emblem}${brandText}`;

  const facultyOffset = (faculty.length - 1) * 30;
  const front = `${photo}
    <text x="32" y="584" fill="#fff" font-size="30" font-weight="600" letter-spacing=".55" font-family="Arial, Helvetica, sans-serif">${label}</text>
    <text x="32" y="632" fill="#fff" font-size="23" font-weight="700" letter-spacing=".7" font-family="Arial, Helvetica, sans-serif">FACULTY OF</text>
    ${faculty.map((line, index) => `<text x="32" y="${674 + index * 30}" fill="#fff" font-size="33" font-weight="700" letter-spacing=".35" font-family="Arial, Helvetica, sans-serif">${escapeXml(line)}</text>`).join("")}
    <text x="32" y="${740 + facultyOffset}" fill="#fff" font-size="25" font-weight="650" letter-spacing=".2" font-family="Arial, Helvetica, sans-serif">${holder}</text>
    <text x="32" y="${800 + facultyOffset}" fill="#fff" font-size="22.5" font-weight="550" letter-spacing=".3" font-family="Arial, Helvetica, sans-serif">${program}</text>
    <text x="32" y="${860 + facultyOffset}" fill="#fff" font-size="21.5" font-weight="600" letter-spacing=".65" font-family="Arial, Helvetica, sans-serif">${code}</text>
    <text x="32" y="${920 + facultyOffset}" fill="#fff" fill-opacity=".96" font-size="20" font-weight="550" letter-spacing=".2" font-family="Arial, Helvetica, sans-serif">${year}</text>`;

  const back = `<circle cx="214" cy="302" r="92" fill="#fff" fill-opacity=".96"/>
    ${logo ? cardImage(logo, { x: 150, y: 237, width: 128, height: 128, contain: true }) : officialCrest ? cardImage(officialCrest, { x: 148, y: 228, width: 132, height: 150, contain: true }) : `<path d="M166 344V260h25l24 34 24-34h25v84h-23v-49l-26 34-26-34v49z" fill="#f30d43"/>`}
    <text x="32" y="448" fill="#fff" font-size="22" font-weight="700" letter-spacing="1" font-family="Arial, Helvetica, sans-serif">${institutionSafe}</text>
    <text x="32" y="491" fill="#fff" fill-opacity=".78" font-size="19" font-weight="500" font-family="Arial, Helvetica, sans-serif">${label}</text>
    <path d="M32 529h430" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>
    <text x="32" y="583" fill="#fff" fill-opacity=".82" font-size="14" font-weight="700" letter-spacing="1.5" font-family="Arial, Helvetica, sans-serif">${holder}</text>
    ${faculty.map((line, index) => `<text x="32" y="${633 + index * 25}" fill="#fff" font-size="19" font-weight="700" font-family="Arial, Helvetica, sans-serif">${escapeXml(line)}</text>`).join("")}
    <text x="32" y="682" fill="#fff" fill-opacity=".88" font-size="17" font-family="Arial, Helvetica, sans-serif">${program}</text>
    <text x="32" y="742" fill="#fff" fill-opacity=".88" font-size="17" font-family="Arial, Helvetica, sans-serif">${code}</text>
    <text x="32" y="790" fill="#fff" fill-opacity=".88" font-size="15" font-family="Arial, Helvetica, sans-serif">${year}</text>
    ${backBarcode(barcodeValue)}
    `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="1000" viewBox="0 0 640 1000" role="img">
    <title>${escapeXml(institution)} — ${label}</title>
    <defs>
      <linearGradient id="red" x1="0" y1="0" x2="0.9" y2="1"><stop stop-color="#f6144b"/><stop offset="1" stop-color="#e90b41"/></linearGradient>
      <linearGradient id="orange" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffc17e"/><stop offset="1" stop-color="#f5ab67"/></linearGradient>
      <filter id="white-mark" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0.18 -1.17 0 1 0"/></filter>
      <pattern id="grain" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".7" fill="#fff" fill-opacity=".13"/><circle cx="11" cy="9" r=".6" fill="#7f0b2d" fill-opacity=".13"/></pattern>
      <clipPath id="outer"><rect x="10" y="10" width="620" height="980" rx="34"/></clipPath>
    </defs>
    <g clip-path="url(#outer)">
      <rect x="10" y="10" width="620" height="980" fill="url(#red)"/>
      <rect x="10" y="10" width="500" height="980" fill="url(#grain)"/>
      <rect x="510" y="10" width="120" height="980" fill="url(#orange)"/>
      <path d="M508 10h3v980h-3z" fill="#ffefdc" fill-opacity=".72"/>
      ${brandMarkup}
      ${face === "front" ? front : back}
      ${sideBarcode(barcodeValue)}
    </g>
    <rect x="10" y="10" width="620" height="980" rx="34" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>
  </svg>`;
  return svg;
}
