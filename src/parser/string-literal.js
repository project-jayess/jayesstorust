const escapes = new Map([
  ["n", "\n"], ["r", "\r"], ["t", "\t"], ["b", "\b"], ["f", "\f"],
  ["v", "\v"], ["0", "\0"], ["\\", "\\"], ['"', '"'], ["'", "'"],
]);

export function parseString(text, fail) {
  return decodeString(text.slice(1, -1), fail);
}

export function parseTemplateText(text, fail) {
  return decodeString(text.replace(/\r\n?/gu, "\n"), fail, true);
}

function decodeString(contents, fail, template = false) {
  let result = "";
  for (let index = 0; index < contents.length; index++) {
    const character = contents[index];
    if (character !== "\\") {
      result += character;
      continue;
    }
    const escape = contents[++index];
    if (template && /[\n\u2028\u2029]/u.test(escape)) continue;
    if (template && (escape === "`" || escape === "$")) {
      result += escape;
    } else if (escape === "x" || escape === "u") {
      const length = escape === "u" ? 4 : 2;
      const digits = contents.slice(index + 1, index + 1 + length);
      if (digits.length !== length || !/^[\da-f]+$/iu.test(digits)) fail("Invalid hexadecimal string escape");
      result += String.fromCharCode(Number.parseInt(digits, 16));
      index += length;
    } else {
      if (!escapes.has(escape) || (escape === "0" && /\d/u.test(contents[index + 1] ?? ""))) {
        fail(`Unsupported string escape '\\${escape}'`);
      }
      result += escapes.get(escape);
    }
  }
  for (const character of result) {
    const codepoint = character.codePointAt(0);
    if (codepoint >= 0xd800 && codepoint <= 0xdfff) fail("String contains an unpaired UTF-16 surrogate");
  }
  return result;
}
