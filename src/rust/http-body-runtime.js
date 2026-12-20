export const httpBodyRuntime = `
type JayessHttpRequest = jayess_tiny_http::Request;
type JayessHttpBody = std::io::Result<JayessHttpContent>;

enum JayessHttpContent {
    Ready(Vec<u8>),
    Reject(u16),
}

fn jayess_read_http_body(request: &mut JayessHttpRequest, maximum: usize) -> JayessHttpBody {
    use std::io::Read as _;
    if request.body_length().is_some_and(|length| length > maximum) { return Ok(JayessHttpContent::Reject(413)); }
    let limit = (maximum as u64).saturating_add(1);
    let mut body = Vec::new();
    request.as_reader().take(limit).read_to_end(&mut body)?;
    if body.len() > maximum { return Ok(JayessHttpContent::Reject(413)); }
    Ok(JayessHttpContent::Ready(body))
}
`;
