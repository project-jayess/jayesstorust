export const httpSignedCookieRuntime = `
use jayess_ring::hmac;

fn signing_key(secret: &str) -> Result<hmac::Key, &'static str> {
    if secret.is_empty() {
        return Err("expected a non-empty secret");
    }
    Ok(hmac::Key::new(hmac::HMAC_SHA256, secret.as_bytes()))
}

fn valid_session_value(value: &str) -> bool {
    !value.is_empty() && !value.contains(['.', ';'])
}

pub(crate) fn sign(value: &str, secret: &str) -> Result<String, &'static str> {
    let key = signing_key(secret)?;
    if !valid_session_value(value) {
        return Err("expected a non-empty value without dots or semicolons");
    }
    let tag = hmac::sign(&key, value.as_bytes());
    let mut signed = String::with_capacity(value.len() + 1 + tag.as_ref().len() * 2);
    signed.push_str(value);
    signed.push('.');
    let digits = b"0123456789abcdef";
    for &byte in tag.as_ref() {
        signed.push(digits[usize::from(byte >> 4)] as char);
        signed.push(digits[usize::from(byte & 15)] as char);
    }
    Ok(signed)
}

fn decode_tag(text: &str) -> Option<[u8; 32]> {
    let mut tag = [0; 32];
    if text.len() != tag.len() * 2 {
        return None;
    }
    let digit = |byte| match byte {
        b'0'..=b'9' => Some(byte - b'0'),
        b'a'..=b'f' => Some(byte - b'a' + 10),
        _ => None,
    };
    for (byte, pair) in tag.iter_mut().zip(text.as_bytes().chunks_exact(2)) {
        *byte = (digit(pair[0])? << 4) | digit(pair[1])?;
    }
    Some(tag)
}

pub(crate) fn verify<'a>(
    signed: Option<&'a str>,
    secret: &str,
) -> Result<Option<&'a str>, &'static str> {
    let key = signing_key(secret)?;
    let Some((value, signature)) = signed.and_then(|text| text.split_once('.')) else {
        return Ok(None);
    };
    let Some(tag) = decode_tag(signature) else {
        return Ok(None);
    };
    Ok(
        (valid_session_value(value) && hmac::verify(&key, value.as_bytes(), &tag).is_ok())
            .then_some(value),
    )
}

pub(crate) fn sign_for_cookie(value: &str, secret: &str) -> Result<String, &'static str> {
    // RFC 6265 cookie-octet. Only the signed format's separator may be a dot.
    if !value.bytes().all(|byte| {
        matches!(byte,
            b'!' | b'#'..=b'+' | b'-'..=b':' | b'<'..=b'[' | b']'..=b'~'
        )
    }) {
        return Err("expected a cookie-safe ASCII value");
    }
    sign(value, secret)
}
`;
