import { join } from "jayess:array";

export function decimal(value) {
  return join([value], "");
}

export function failAt(filename, line, column, message) {
  throw join([filename, ":", line, ":", column, ": ", message], "");
}
