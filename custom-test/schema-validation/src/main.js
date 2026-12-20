import * as schema from "jayess:validate";
import { parse } from "jayess:json";
import { print } from "jayess:console";

function main() {
  const config = schema.config({
    profiles: schema.arrayOf(schema.objectOf({
      name: schema.string(),
      mode: schema.oneOf(["local", "remote"]),
    })),
    enabled: schema.optional(schema.boolean()),
    limit: schema.nullable(schema.number()),
  });
  if (!schema.isSchema(config) || schema.isSchema({ kind: "object" })) { return 6; }
  const good = { profiles: [{ name: "demo", mode: "local" }], limit: null };
  if (schema.assertValid(config, good) !== good) { return 1; }
  const bad = parse('{"profiles":[{"name":1,"mode":"other"}],"extra":true}');
  const result = schema.validate(config, bad);
  if (result.ok || result.value !== bad) { return 2; }
  var count = 0;
  for (const error of result.errors) {
    print(error);
    count = count + 1;
  }
  if (count !== 4) { return 3; }
  try {
    schema.assertValid(config, bad);
    return 4;
  } catch (error) {
    if (error !== "jayess:validate: $.profiles[0].name must be string, got number") { return 5; }
  }
  return 0;
}
