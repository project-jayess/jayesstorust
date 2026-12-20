export const runtimeX509Records = `
fn with_x509<T>(value: &V, operation: &str, read: impl FnOnce(X509Info, PemView<'_>) -> T) -> T {
    let invalid = format!("crypto.{operation}: invalid PEM certificate container");
    with_pem(value, &invalid, |view| {
        if !view.is_certificate() { fault(&invalid); }
        read(x509_info(view.der), view)
    })
}

fn x509_fields(info: &X509Info) -> Vec<(&'static str, V)> {
    vec![("subject", info.subject.as_deref().map_or(V::Null, V::text)),
        ("issuer", info.issuer.as_deref().map_or(V::Null, V::text)),
        ("serialNumber", info.serial_number.as_deref().map_or(V::Null, V::text)),
        ("validityStart", info.validity_start().map_or(V::Null, V::text)),
        ("validityEnd", info.validity_end().map_or(V::Null, V::text))]
}

pub fn crypto_certificateMetadata(args: Vec<V>) -> V {
    with_x509(&args[0], "certificateMetadata", |info, _| V::record(x509_fields(&info)))
}

pub fn crypto_certificateSubject(args: Vec<V>) -> V {
    with_x509(&args[0], "certificateSubject", |info, _| info.subject.map_or(V::Null, V::text))
}

pub fn crypto_certificateIssuer(args: Vec<V>) -> V {
    with_x509(&args[0], "certificateIssuer", |info, _| info.issuer.map_or(V::Null, V::text))
}

pub fn crypto_certificateSerialNumber(args: Vec<V>) -> V {
    with_x509(&args[0], "certificateSerialNumber", |info, _| info.serial_number.map_or(V::Null, V::text))
}

pub fn crypto_certificateValidityStart(args: Vec<V>) -> V {
    with_x509(&args[0], "certificateValidityStart", |info, _| info.validity_start().map_or(V::Null, V::text))
}

pub fn crypto_certificateValidityEnd(args: Vec<V>) -> V {
    with_x509(&args[0], "certificateValidityEnd", |info, _| info.validity_end().map_or(V::Null, V::text))
}

pub fn crypto_certificateValidityAt(args: Vec<V>) -> V {
    with_x509(&args[0], "certificateValidityAt", |info, _| {
        let (reason, checked_at) = x509_validity(&info, text(&args[1]))
            .unwrap_or_else(|message| fault(&format!("crypto.certificateValidityAt: {message}")));
        V::record(vec![("valid", V::Bool(reason == "valid")), ("reason", V::text(reason)), ("checkedAt", V::text(checked_at)),
            ("validityStart", info.validity_start().map_or(V::Null, V::text)), ("validityEnd", info.validity_end().map_or(V::Null, V::text))])
    })
}
`;
