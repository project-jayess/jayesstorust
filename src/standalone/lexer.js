import { get, join, length, mutable, pop, push } from "jayess:array";
import { includes } from "jayess:string";
import { input, current, ahead, advance, lexError } from "./lex-input.js";
import { readString } from "./lex-string.js";
import { balanceTemplate, beginTemplate } from "./lex-template.js";
import { beginMarkup, markupStarts, stepMarkup } from "./lex-markup.js";
import { lexFrame } from "./lex-frame.js";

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
  return { kind, text, line, column, filename: state.filename };
}

function stepCode(state, tokens, frames, frame) {
  trivia(state);
  if (current(state) === "`") { beginTemplate(state, tokens, frame.templates); return; }
  if (markupStarts(state, get(tokens, length(tokens) - 1))) { beginMarkup(state, tokens, frames); return; }
  const item = token(state);
  push(tokens, item);
  if (frame.embedded && length(frame.templates) === 0 && item.kind === "symbol") {
    if (item.text === "{") { frame.braces = frame.braces + 1; }
    if (item.text === "}") {
      if (frame.braces === 0) { pop(frames); return; }
      frame.braces = frame.braces - 1;
    }
  }
  balanceTemplate(state, tokens, frame.templates, item);
  if (item.kind === "end") {
    if (frame.embedded) { lexError(state, "Unterminated markup expression"); }
    pop(frames);
  }
}

export function tokenList(filename = "") {
  const tokens = mutable([{ kind: "", text: "", line: 0, column: 0, filename }]);
  pop(tokens);
  return tokens;
}

export function lex(source, filename) {
  const tokens = tokenList(filename);
  const state = input(source, filename);
  const frames = mutable([lexFrame("code")]);
  while (length(frames) > 0) {
    const frame = get(frames, length(frames) - 1);
    if (frame !== null) {
      if (frame.mode === "code") { stepCode(state, tokens, frames, frame); }
      else { stepMarkup(state, tokens, frames, frame); }
    }
  }
  return tokens;
}
