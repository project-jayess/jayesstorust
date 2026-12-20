export const httpClientTransport = `
type HttpClientResponse = (u16, std::collections::BTreeMap<String, String>, Vec<u8>);

fn jayess_http_agent_config(
    tls: jayess_ureq::tls::TlsConfig, timeout: Option<std::time::Duration>,
) -> jayess_ureq::config::Config {
    jayess_ureq::Agent::config_builder().tls_config(tls).http_status_as_error(false).max_redirects(0)
        .proxy(None).timeout_global(timeout).build()
}

fn jayess_http_request(
    config: jayess_ureq::config::Config, request: jayess_ureq::http::Request<Vec<u8>>,
) -> Result<HttpClientResponse, String> {
    let agent = jayess_ureq::Agent::new_with_config(config);
    let mut response = agent.run(request).map_err(|error| error.to_string())?;
    let status = response.status().as_u16();
    let mut headers = std::collections::BTreeMap::new();
    for (name, value) in response.headers() {
        let value = value.to_str().map_err(|error| error.to_string())?;
        headers.insert(name.as_str().to_owned(), value.to_owned());
    }
    let body = response.body_mut().read_to_vec().map_err(|error| error.to_string())?;
    Ok((status, headers, body))
}
`;
