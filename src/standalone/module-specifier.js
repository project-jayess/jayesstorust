import { startsWith } from "jayess:string";

export function externalModule(specifier) {
  return startsWith(specifier, "jayess:") || startsWith(specifier, "rust:");
}
