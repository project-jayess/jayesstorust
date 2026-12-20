import { serverDefaults, serverTlsFields } from "../stdlib/http-server-options.js";
import { readField } from "./emit-object.js";
import { stringLiteral } from "./value-types.js";

function field(source, type, name) {
  const index = type?.fields.findIndex(([key]) => key === name) ?? -1;
  if (index < 0) return undefined;
  const valueType = type.fields[index][1];
  return { type: valueType, value: readField(source, { index, type: valueType }) };
}

export function emitHttpServerArguments(input, type) {
  const values = [...serverDefaults].map(([name, fallback]) => field("options", type, name)?.value ??
    (typeof fallback === "string" ? stringLiteral(fallback) : `${fallback}.0_f64`));
  const tls = field("options", type, "tls");
  return { setup: `${input === undefined ? "" : `let options = ${input};`}
    let (host, port, max_body) = (${values.join(", ")});`, tls: tls && `
    let tls = ${tls.value};
    let [certificate, private_key] = [${serverTlsFields.map((name) => field("tls", tls.type, name).value).join(", ")}];` };
}

export function emitHttpServerOptions(input, type, checked, fail) {
  const { setup, tls } = emitHttpServerArguments(input, type);
  const address = "(host.as_ref(), port as u16)";
  const bind = tls ? `{
    ${tls}
    let pkcs8 = ${checked("jayess_rustls_pemfile::pkcs8_private_keys(&mut private_key.as_bytes())")};
    if pkcs8.is_empty() && ${checked("jayess_rustls_pemfile::rsa_private_keys(&mut private_key.as_bytes())")}.is_empty() {
      ${fail('"expected an unencrypted PKCS#8 or RSA private key"')}
    }
    ${checked(`jayess_tiny_http::Server::https(${address}, jayess_tiny_http::SslConfig {
      certificate: certificate.as_bytes().to_vec(), private_key: private_key.as_bytes().to_vec(),
    })`)}
  }` : checked(`jayess_tiny_http::Server::http(${address})`);
  return { setup, bind };
}
