import { readFileSync } from "node:fs";
import { parseModule } from "../parser.js";
import { syntaxError } from "../diagnostic.js";
import { partialSourceFiles } from "./partial-source-roots.js";
import { assemblePartialSource } from "./partial-source-assembly.js";

const trivia = String.raw`(?:\s|//[^\r\n\u2028\u2029]*[\r\n\u2028\u2029]|/\*[\s\S]*?\*/)*`;
const partialPrefix = new RegExp(String.raw`\bpartial${trivia}\(${trivia}class\b`, "u");

function fragments(input) {
  const parts = [];
  if (partialPrefix.test(input.source)) {
    parseModule(input.source, input.filename, 0, {
      onPartial: (part, exported) => parts.push({ ...part, input, exported }),
    });
  }
  return parts;
}

export function partialSourceCatalog(roots, entryPath) {
  const files = new Map();
  const groups = new Map();
  const owners = new Map();
  for (const path of partialSourceFiles(roots)) {
    if (path === entryPath) continue;
    const parts = fragments({ source: readFileSync(path, "utf8"), filename: path, path });
    if (!parts.length) continue;
    files.set(path, parts);
    for (const part of parts) {
      if (!groups.has(part.name)) groups.set(part.name, []);
      groups.get(part.name).push(part);
    }
  }

  return function prepare(input, discover = true) {
    const scanned = discover && input.path === input.filename ? files.get(input.path) : undefined;
    const parts = scanned?.[0].input.source === input.source ? scanned : fragments(input);
    return assemblePartialSource(input, parts, (head) => {
      const contributions = discover ? groups.get(head.name) ?? [] : [];
      if (contributions.length) {
        const owner = owners.get(head.name);
        if (owner && owner !== input.path) {
          throw syntaxError(input.source, input.filename, head.start,
            `Partial class '${head.name}' is already assembled in '${owner}'. Import the class from that module`);
        }
        owners.set(head.name, input.path);
      }
      return contributions.filter((part) => part.input.path !== input.path);
    });
  };
}
