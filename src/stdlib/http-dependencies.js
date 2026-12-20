export const httpClientDependency = { name: "ureq", alias: "jayess_ureq",
  location: { version: "=3.6.0", "default-features": false, features: ["native-tls"] } };

export const httpServerDependency = { name: "tiny_http", alias: "jayess_tiny_http",
  location: { version: "=0.12.0", features: ["ssl-rustls"] } };

export const httpPemDependency = { name: "rustls-pemfile", alias: "jayess_rustls_pemfile",
  location: { version: "=1.0.4" } };
