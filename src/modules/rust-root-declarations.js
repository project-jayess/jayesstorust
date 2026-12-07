import { rustRootTokens } from "./rust-source-tokens.js";

const startsItem = (token) => token === undefined || token === ";" || token === "}";
const restrictedVisibility = /^pub\s*\(\s*(?:crate|self|super|in\s+(?:crate|self|super)(?:\s*::\s*[A-Za-z_]\w*)*)\s*\)$/u;

export function* rustRootDeclarations(source, keyword) {
  let previous;
  let previousOffset;
  let beforePrevious;
  let attributes = [];
  let attributeStart;
  for (const match of rustRootTokens(source)) {
    const [token] = match;
    if (token === keyword) {
      yield {
        text: source.slice(match.index + token.length),
        public: previous === "pub",
        unconditional: startsItem(previous) ||
          (["pub", "restrictedVisibility"].includes(previous) && startsItem(beforePrevious)),
        attributes,
      };
    }
    if (token === ")" && previous === "pub" && restrictedVisibility.test(source.slice(previousOffset, match.index + 1))) {
      previous = "restrictedVisibility";
      continue;
    }
    const crateAttribute = token === "]" && previous === "!" && beforePrevious === "#";
    if (token === "#" && (startsItem(previous) || previous === "]")) {
      attributeStart = match.index;
    } else if (token === "]" && attributeStart !== undefined) {
      if (!crateAttribute) attributes = [...attributes, source.slice(attributeStart, match.index + 1)];
      attributeStart = undefined;
    } else if (attributeStart === undefined && token !== "pub") {
      attributes = [];
    }
    beforePrevious = previous;
    previous = crateAttribute ? ";" : token;
    previousOffset = match.index;
  }
}
