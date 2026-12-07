export const serverDefaults = new Map([["host", "127.0.0.1"], ["port", 0], ["maxBodyBytes", 1048576]]);
export const serverTlsFields = ["certificate", "privateKey"];

export function checkServerOptions(type, node, fail) {
  if (type?.kind !== "record" || type.sparse) fail(node, "HTTP server options require a fixed object");
  for (const [name, field] of type.fields) {
    if (name === "tls") {
      if (field?.kind !== "record" || field.sparse || field.fields.length !== serverTlsFields.length ||
          !serverTlsFields.every((key) => field.fields.some(([name, type]) => name === key && type === "string"))) {
        fail(node, "HTTP server TLS requires string certificate and privateKey fields");
      }
    } else if (!serverDefaults.has(name) || field !== typeof serverDefaults.get(name)) {
      fail(node, `Invalid HTTP server option '${name}'`);
    }
  }
}
