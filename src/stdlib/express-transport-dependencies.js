import { httpPemDependency } from "./http-dependencies.js";

export const expressTokio = { name: "tokio", alias: "jayess_express_tokio", location: { version: "=1.48.0",
  features: ["rt", "net", "time", "sync", "macros", "fs", "io-util"] } };
export const expressHyper = { name: "hyper", alias: "jayess_express_hyper", location: { version: "=1.8.1",
  features: ["server", "http1"] } };
export const expressHyperUtil = { name: "hyper-util", alias: "jayess_express_hyper_util", location: { version: "=0.1.18",
  features: ["tokio"] } };
export const expressBodyUtil = { name: "http-body-util", alias: "jayess_express_body", location: { version: "=0.1.3" } };
export const expressTls = { name: "tokio-rustls", alias: "jayess_express_tls", location: { version: "=0.26.4",
  "default-features": false, features: ["ring", "tls12"] } };

export const expressTransportDependencies = [expressTokio, expressHyper, expressHyperUtil, expressBodyUtil, expressTls, httpPemDependency];

