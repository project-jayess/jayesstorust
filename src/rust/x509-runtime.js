export const x509Runtime = `
use jayess_chrono::{DateTime, SecondsFormat, Utc};

struct X509Info {
    subject: Option<String>,
    issuer: Option<String>,
    serial_number: Option<String>,
    window: Option<(i64, i64)>,
}

impl X509Info {
    fn validity_start(&self) -> Option<String> { self.window.and_then(|(start, _)| x509_format_time(start)) }
    fn validity_end(&self) -> Option<String> { self.window.and_then(|(_, end)| x509_format_time(end)) }
}

fn x509_format_time(seconds: i64) -> Option<String> {
    DateTime::<Utc>::from_timestamp(seconds, 0).map(|time| time.to_rfc3339_opts(SecondsFormat::Millis, true))
}

fn x509_info(der: &[u8]) -> X509Info {
    let certificate = jayess_x509::parse_x509_certificate(der).ok()
        .and_then(|(remaining, cert)| remaining.is_empty().then_some(cert));
    X509Info {
        subject: certificate.as_ref().map(|cert| cert.subject().to_string()),
        issuer: certificate.as_ref().map(|cert| cert.issuer().to_string()),
        serial_number: certificate.as_ref().map(|cert| cert.raw_serial_as_string()),
        window: certificate.as_ref().map(|cert|
            (cert.validity().not_before.timestamp(), cert.validity().not_after.timestamp())),
    }
}

fn x509_validity(info: &X509Info, timestamp: &str) -> Result<(&'static str, String), &'static str> {
    let checked = DateTime::parse_from_rfc3339(timestamp).map_err(|_| "expected an RFC 3339 timestamp")?.with_timezone(&Utc);
    let reason = match info.window {
        Some((start, end)) if start <= end => {
            match (DateTime::<Utc>::from_timestamp(start, 0), DateTime::<Utc>::from_timestamp(end, 0)) {
                (Some(start), _) if checked < start => "not-yet-valid",
                (_, Some(end)) if checked > end => "expired",
                (Some(_), Some(_)) => "valid",
                _ => "unavailable",
            }
        }
        _ => "unavailable",
    };
    Ok((reason, checked.to_rfc3339_opts(SecondsFormat::AutoSi, true)))
}
`;
