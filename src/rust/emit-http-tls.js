import { iterationPlan } from "../semantic/check-iteration.js";
import { readField } from "./emit-object.js";
import { emitValueIterator } from "./emit-value-iterator.js";

export function emitHttpTls(options, type, checked, fail) {
  const anchors = type?.fields.findIndex(([name]) => name === "trustAnchors") ?? -1;
  const field = type?.fields[anchors]?.[1];
  const plan = field ? iterationPlan("of", field) : undefined;
  return `
    use jayess_ureq::tls::{Certificate, RootCerts, TlsConfig, TlsProvider};
    let roots = ${plan ? `{
      let tls = ${options};
      let anchors = ${readField("tls", { index: anchors, type: field })};
      if !url.starts_with("https://") { ${fail('"TLS options require HTTPS"')} }
      let certificates = (${emitValueIterator("anchors", plan.iteration, plan.element)})
        .map(|pem| ${checked("Certificate::from_pem(pem.as_bytes())")}).collect::<Vec<_>>();
      if certificates.is_empty() { ${fail('"expected at least one trust anchor"')} }
      RootCerts::from(certificates)
    }` : "RootCerts::PlatformVerifier"};
    let tls = TlsConfig::builder().provider(TlsProvider::NativeTls).root_certs(roots).build();
  `;
}
