import { base64Encode } from "./emit-base64.js";

export const normalizePem = `
  fn normalize_pem(label: &str, der: &[u8]) -> String {
    let encoded = ${base64Encode("der")};
    let mut pem = format!("-----BEGIN {}-----\\n", label);
    for line in encoded.as_bytes().chunks(64) {
      pem.push_str(std::str::from_utf8(line).unwrap());
      pem.push('\\n');
    }
    pem.push_str(&format!("-----END {}-----\\n", label));
    pem
  }
`;
