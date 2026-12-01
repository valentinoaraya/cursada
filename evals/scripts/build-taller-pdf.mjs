import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const pages = [
  "El almácigo de lechuga se arma en una bandeja con tierra fina. La semilla de lechuga germina cuando el almácigo está a 18 grados. Si la bandeja queda al sol directo, la tierra se seca y la semilla no abre. El almácigo se riega con un pulverizador, sin encharcar la planta. El bancal todavía no entra en este paso.",
  "El trasplante saca la planta del almácigo y la lleva al bancal. Se trasplanta cuando la planta tiene 4 hojas verdaderas. Antes de eso la raíz es corta y la planta se marchita en el suelo. El hoyo se riega apenas se apoya la planta. La hoja nueva se deja al aire.",
  "El bancal se prepara antes de recibir la planta. La capa de arriba lleva 5 centímetros de compost. Ese compost se mezcla con el suelo y no se deja en un montón aparte. Un compost fresco quema la raíz. El agua de ese día alcanza para humedecer la mezcla.",
  "El agua del bancal se da temprano. El riego de mañana evita el hongo del follaje, porque la hoja llega seca a la noche. Regar al mediodía quema la hoja mojada. El agua cae en el suelo, al pie de la planta, y no sobre la hoja.",
  "Después del trasplante se cubre el suelo. La paja guarda la humedad del bancal y frena la maleza. Una capa fina no alcanza: tiene que tapar el suelo alrededor de la planta. La paja no se entierra ni se pega a la hoja. El agua pasa igual por esa cubierta.",
  "El tomate indeterminado crece en el bancal todo el verano. Del tomate indeterminado se sacan los brotes de la axila. El brote sale entre el tallo y la hoja. Si se lo deja, la planta se llena de ramas y da menos fruto. El agua sigue yendo al suelo, no a la herida.",
  "En el brote tierno de la planta aparece un insecto chico. Ese insecto se saca con agua jabonosa. La mezcla se aplica de tarde y se enjuaga al otro día. No se usa aceite de cocina, porque tapa la hoja y no deja respirar el bancal.",
  "El zapallo del bancal abre flor macho y flor hembra. El fruto cuaja si se pasa el polen de la flor macho a la flor hembra. La flor hembra se reconoce por el pequeño fruto bajo el pétalo. Sin esa pasada, el fruto se pone negro y cae. La planta sigue pidiendo agua en el suelo.",
  "La raíz naranja crece bajo el suelo del bancal. Se saca cuando el hombro asoma y ya se ve el color. Si se espera más, el centro se pone duro. Se afloja la tierra al costado para no cortar la planta. El agua de la cosecha no hace falta.",
  "La semilla de poroto se junta cuando la vaina está seca. La semilla de poroto se guarda seca en un frasco oscuro. El frasco se cierra para que no entre humedad. Una semilla húmeda se echa a perder y no nace al año siguiente. No hace falta agua hasta la siembra.",
  "Hay plantas que dejan nitrógeno en el suelo del bancal. Después de una de esas, se planta una hoja y no otra legumbre. Repetir el mismo grupo cansa el suelo y la planta siguiente rinde menos. La hoja nueva aprovecha lo que quedó. El agua de riego no cambia.",
  "La herramienta de acero se usa en el suelo del bancal. Después de usarla se limpia y se seca para que no se oxide el acero. El barro húmedo se come el filo. Se guarda colgada, lejos de la planta y del agua. Una hoja de metal mojada no dura la temporada.",
];

const out = join(dirname(fileURLToPath(import.meta.url)), "../fixtures/taller.pdf");
writeFileSync(out, pdfFromPages(pages));

function pdfFromPages(pageTexts) {
  const streams = pageTexts.map((text) => contentStream(wrap(text)));
  const objects = new Map();
  objects.set(1, "<< /Type /Catalog /Pages 2 0 R >>");
  const kids = [];
  let next = 4;
  for (const stream of streams) {
    const pageId = next++;
    const contentId = next++;
    kids.push(`${pageId} 0 R`);
    objects.set(
      pageId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${contentId} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`,
    );
    objects.set(contentId, `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`);
  }
  objects.set(2, `<< /Type /Pages /Count ${streams.length} /Kids [${kids.join(" ")}] >>`);
  objects.set(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");

  let body = "%PDF-1.4\n";
  const offsets = [0];
  const max = next - 1;
  for (let id = 1; id <= max; id++) {
    offsets[id] = Buffer.byteLength(body, "latin1");
    body += `${id} 0 obj\n${objects.get(id)}\nendobj\n`;
  }
  const xref = Buffer.byteLength(body, "latin1");
  body += `xref\n0 ${max + 1}\n`;
  body += "0000000000 65535 f \n";
  for (let id = 1; id <= max; id++) {
    body += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer << /Size ${max + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(body, "latin1");
}

function contentStream(lines) {
  const commands = ["BT", "/F1 11 Tf", "50 740 Td"];
  for (const [index, line] of lines.entries()) {
    if (index > 0) {
      commands.push("0 -16 Td");
    }
    commands.push(`${hex(line)} Tj`);
  }
  commands.push("ET");
  return commands.join("\n");
}

function wrap(text) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line === "" ? word : `${line} ${word}`;
    if (next.length > 90 && line !== "") {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line !== "") {
    lines.push(line);
  }
  return lines;
}

function hex(line) {
  return `<${Buffer.from(line, "latin1").toString("hex")}>`;
}
