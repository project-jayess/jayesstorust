export const runtimePemView = `
struct PemView<'a> {
    kind: &'a str,
    source: &'a str,
    label: &'a str,
    pem: &'a str,
    der: &'a [u8],
}

impl PemView<'_> {
    fn is_certificate(&self) -> bool { pem_certificate(self.kind, self.source, self.label, self.der) }
    fn is_anchor(&self) -> bool {
        self.is_certificate() && self.pem == normalize_pem("CERTIFICATE", self.der)
    }
}

fn with_pem<T>(value: &V, invalid: &str, read: impl FnOnce(PemView<'_>) -> T) -> T {
    let V::Record(record) = value else { fault(invalid); };
    let fields = record.borrow();
    let field = |name| fields.get(name).unwrap_or_else(|| fault(invalid));
    let text = |name| match field(name) { V::Text(value) => value.as_ref(), _ => fault(invalid) };
    let V::Bytes(der) = field("bytes") else { fault(invalid); };
    let der = der.borrow();
    read(PemView {
        kind: text("kind"), source: text("source"), label: text("label"), pem: text("pem"), der: &der,
    })
}
`;
