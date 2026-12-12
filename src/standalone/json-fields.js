import { get, asString } from "jayess:json";

export function stringField(value, key) {
  const field = get(value, key);
  return field === null ? null : asString(field);
}
