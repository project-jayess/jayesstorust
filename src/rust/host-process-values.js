export function invalidEnvironmentKey(key) {
  return `${key}.is_empty() || ${key}.contains(['=', '\\0'])`;
}

export function checkedExitStatus(value, invalid, action) {
  return `{
    let code: f64 = ${value};
    if !(code.fract() == 0.0 && (i32::MIN as f64..=i32::MAX as f64).contains(&code)) {
      ${invalid}
    }
    ${action}
  }`;
}
