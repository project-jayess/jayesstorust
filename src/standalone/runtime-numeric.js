export function runtime_numeric() {
  return `
macro_rules! unary_math {
    ($($helper:ident => $method:ident),+ $(,)?) => {
        $(pub fn $helper(args: Vec<V>) -> V { V::Number(number(&args[0]).$method()) })+
    };
}

unary_math!(math_abs => abs, math_floor => floor, math_ceil => ceil,
    math_round => round, math_sin => sin, math_cos => cos);

fn extrema(args: &[V], select: fn(f64, f64) -> f64) -> V {
    V::Number(args.iter().map(number).reduce(select).unwrap_or_else(|| fault("Expected at least one number")))
}

pub fn math_min(args: Vec<V>) -> V { extrema(&args, f64::min) }
pub fn math_max(args: Vec<V>) -> V { extrema(&args, f64::max) }

pub fn math_sqrt(args: Vec<V>) -> V {
    let value = number(&args[0]);
    if value < 0.0 { V::Null } else { V::Number(value.sqrt()) }
}

pub fn math_pow(args: Vec<V>) -> V {
    V::Number(number(&args[0]).powf(number(&args[1])))
}

pub fn math_atan2(args: Vec<V>) -> V {
    V::Number(number(&args[0]).atan2(number(&args[1])))
}

pub fn number_isFinite(args: Vec<V>) -> V {
    V::Bool(matches!(args[0], V::Number(value) if value.is_finite()))
}

pub fn number_isInteger(args: Vec<V>) -> V {
    V::Bool(matches!(args[0], V::Number(value) if value.fract() == 0.0))
}

fn parse_decimal(value: &V, integer: bool) -> V {
    let input = text(value).trim_matches(|ch: char| ch.is_ascii_whitespace() || ch as u32 == 11);
    if integer {
        let digits = input.strip_prefix(['+', '-']).unwrap_or(input);
        if digits.is_empty() || !digits.bytes().all(|byte| byte.is_ascii_digit()) { return V::Null; }
    }
    input.parse::<f64>().ok().filter(|number| number.is_finite()).map(V::Number).unwrap_or(V::Null)
}

pub fn number_parseFloat(args: Vec<V>) -> V { parse_decimal(&args[0], false) }
pub fn number_parseInt(args: Vec<V>) -> V { parse_decimal(&args[0], true) }
`;
}
