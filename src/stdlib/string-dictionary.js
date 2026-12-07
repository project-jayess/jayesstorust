export const stringDictionary = { kind: "dictionary", element: "string" };

export function isStringRecord(type) {
  return type?.kind === "record" && type.fields.every(([, field]) => field === "string");
}
