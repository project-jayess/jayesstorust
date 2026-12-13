import { join, mutable, pop, push } from "jayess:array";
import { includes } from "jayess:string";
import { input, current, ahead, advance, lexError } from "./lex-input.js";
import { readString } from "./lex-string.js";
import { balanceTemplate, beginTemplate } from "./lex-template.js";

function contains(text, char) {
  return char !== "" && includes(text, char);
}

function digit(char) {
  return contains("0123456789", char);
}

function letter(char) {
  return contains("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$", char);
}

function word(state) {
  const parts = mutable([advance(state)]);
  while (letter(current(state)) || digit(current(state))) {
    push(parts, advance(state));
  }
  return join(parts, "");
}

function number(state) {
  const parts = mutable([""]);
  while (digit(current(state))) { push(parts, advance(state)); }
  if (current(state) === ".") {
    push(parts, advance(state));
    while (digit(current(state))) { push(parts, advance(state)); }
  }
  if (contains("eE", current(state))) {
    push(parts, advance(state));
    if (contains("+-", current(state))) { push(parts, advance(state)); }
    if (!digit(current(state))) { lexError(state, "Expected exponent digits"); }
    while (digit(current(state))) { push(parts, advance(state)); }
  }
  return join(parts, "");
}

function trivia(state) {
  while (current(state) !== "") {
    if (contains(" \t\r\n", current(state))) { advance(state); }
    else if (current(state) === "/" && ahead(state, 1) === "/") {
      while (current(state) !== "" && current(state) !== "\r" && current(state) !== "\n") {
        advance(state);
      }
    } else if (current(state) === "/" && ahead(state, 1) === "*") {
      advance(state);
      advance(state);
      while (current(state) !== "*" || ahead(state, 1) !== "/") {
        if (current(state) === "") { lexError(state, "Unterminated block comment"); }
        advance(state);
      }
      advance(state);
      advance(state);
    } else { return; }
  }
}

function symbol(state) {
  const first = advance(state);
  const two = join([first, current(state)], "");
  const three = join([two, ahead(state, 1)], "");
  if (three === "===" || three === "!==" || three === "...") {
    advance(state);
    advance(state);
    return three;
  }
  if (current(state) !== "" && includes(" <= >= && || ?? ?. ++ -- ** == != => ", join([" ", two, " "], ""))) {
    advance(state);
    return two;
  }
  if (contains("[]().,{}=?:;<>!+*/%-", first)) { return first; }
  lexError(state, join(["Unexpected character ", first], ""));
  return "";
}

function token(state) {
  const line = state.line;
  const column = state.column;
  const char = current(state);
  var kind = "symbol";
  var text = "";
  if (char === "") { kind = "end"; }
  else if (letter(char)) { kind = "word"; text = word(state); }
  else if (char === "#" && letter(ahead(state, 1))) {
    kind = "private";
    text = join([advance(state), word(state)], "");
  }
  else if (digit(char) || (char === "." && digit(ahead(state, 1)))) {
    kind = "number";
    text = number(state);
  } else if (char === "'" || char === "\"") {
    kind = "string";
    text = readString(state, char);
  } else { text = symbol(state); }
  return { kind, text, line, column };
}

export function lex(source, filename) {
  const state = input(source, filename);
  const frames = mutable([{ depth: 1 }]);
  const tokens = mutable([{ kind: "", text: "", line: 0, column: 0 }]);
  pop(frames);
  pop(tokens);
  var kind = "";
  while (kind !== "end") {
    trivia(state);
    if (current(state) === "`") {
      beginTemplate(state, tokens, frames);
    } else {
      const item = token(state);
      push(tokens, item);
      balanceTemplate(state, tokens, frames, item);
      kind = item.kind;
    }
  }
  return tokens;
}
