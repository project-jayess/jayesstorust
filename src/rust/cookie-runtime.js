export const cookieName = `
fn valid_cookie_name(name: &str) -> bool {
    !name.is_empty() && name.bytes().all(|byte|
        byte.is_ascii_alphanumeric() || b"!#$%&'*+-.^_\\x60|~".contains(&byte))
}
`;

export const cookieParsing = `
fn cookie_pairs(header: &str) -> impl Iterator<Item = (&str, &str)> + '_ {
    header.split(';').filter_map(|part| {
        let (name, value) = part.split_once('=')?;
        let name = name.trim();
        valid_cookie_name(name).then(|| (name, value.trim()))
    })
}
`;

export const cookieFormatting = `
#[derive(Default)]
struct CookieOptions {
    path: Option<std::rc::Rc<str>>,
    domain: Option<std::rc::Rc<str>>,
    max_age: Option<f64>,
    expires: Option<std::rc::Rc<str>>,
    http_only: bool,
    secure: bool,
    same_site: Option<std::rc::Rc<str>>,
}

fn valid_cookie_field(value: &str) -> bool {
    !value.chars().any(|ch| ch.is_control() || ch == ';')
}

fn append_cookie_field(output: &mut String, label: &str, value: &str) {
    output.push_str("; ");
    output.push_str(label);
    output.push('=');
    output.push_str(value);
}

fn format_cookie(name: &str, value: &str, options: &CookieOptions) -> Result<String, &'static str> {
    if !valid_cookie_name(name) { return Err("invalid cookie name"); }
    if !valid_cookie_field(value) { return Err("invalid cookie value"); }
    let mut output = format!("{name}={value}");
    if let Some(path) = options.path.as_deref() {
        if path.is_empty() || !valid_cookie_field(path) { return Err("invalid path option"); }
        append_cookie_field(&mut output, "Path", path);
    }
    if let Some(domain) = options.domain.as_deref() {
        if domain.is_empty() || !domain.bytes().all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'.' | b'-')) {
            return Err("invalid domain option");
        }
        append_cookie_field(&mut output, "Domain", domain);
    }
    if let Some(age) = options.max_age {
        if age.fract() != 0.0 || age.abs() > 9_007_199_254_740_991.0 { return Err("invalid maxAge option"); }
        append_cookie_field(&mut output, "Max-Age", &(age as i64).to_string());
    }
    if let Some(expires) = options.expires.as_deref() {
        if expires.is_empty() || !valid_cookie_field(expires) { return Err("invalid expires option"); }
        append_cookie_field(&mut output, "Expires", expires);
    }
    if options.http_only { output.push_str("; HttpOnly"); }
    if options.secure { output.push_str("; Secure"); }
    if let Some(site) = options.same_site.as_deref() {
        let site = match site.to_ascii_lowercase().as_str() {
            "strict" => "Strict", "lax" => "Lax", "none" => "None", _ => return Err("invalid sameSite option"),
        };
        append_cookie_field(&mut output, "SameSite", site);
    }
    Ok(output)
}
`;
