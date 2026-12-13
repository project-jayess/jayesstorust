use serde_json::{json, Value};
use syn::{
    Attribute, Expr, FnArg, GenericArgument, GenericParam, ItemFn, Lit, PathArguments, ReturnType,
    Type, TypePath,
};

pub(crate) fn conditional(attributes: &[Attribute]) -> bool {
    attributes
        .iter()
        .any(|attr| attr.path().is_ident("cfg") || attr.path().is_ident("cfg_attr"))
}

pub(crate) fn signature(function: &ItemFn) -> Result<Value, String> {
    let sig = &function.sig;
    if conditional(&function.attrs) {
        return Err("conditional Rust signatures require an explicit signature".into());
    }
    if sig.unsafety.is_some()
        || sig.asyncness.is_some()
        || sig.variadic.is_some()
        || sig
            .generics
            .params
            .iter()
            .any(|parameter| !matches!(parameter, GenericParam::Lifetime(_)))
    {
        return Err(
            "only safe synchronous Rust functions with concrete parameter types can be discovered"
                .into(),
        );
    }
    let parameters: Vec<_> = sig
        .inputs
        .iter()
        .map(|parameter| match parameter {
            FnArg::Typed(parameter) => scalar(&parameter.ty, false),
            FnArg::Receiver(_) => Err("a native import requires a free function".into()),
        })
        .collect::<Result<_, _>>()?;
    let result = match &sig.output {
        ReturnType::Default => "()".into(),
        ReturnType::Type(_, result) => scalar(result, true)?,
    };
    Ok(json!({ "parameters": parameters, "result": result }))
}

fn scalar(value: &Type, result: bool) -> Result<String, String> {
    if result {
        if let Some(iterator) = crate::iterator_type::range_iterator(value) {
            return Ok(iterator);
        }
    }
    let name = match value {
        Type::Path(path) => scalar_path(path, result),
        Type::Reference(reference) => reference_type(reference, result),
        Type::Tuple(tuple) if tuple.elems.is_empty() && result => Some("()".into()),
        Type::Array(array) => {
            let width = match &array.len {
                Expr::Lit(literal) => match &literal.lit {
                    Lit::Int(value)
                        if value.to_string().bytes().all(|byte| byte.is_ascii_digit()) =>
                    {
                        value.base10_parse::<usize>().ok()
                    }
                    _ => None,
                },
                _ => None,
            };
            width
                .map(|width| scalar(&array.elem, result).map(|item| format!("[{item}; {width}]")))
                .transpose()?
        }
        Type::Slice(slice) => Some(format!("[{}]", scalar(&slice.elem, result)?)),
        Type::Paren(group) => return scalar(&group.elem, result),
        _ => None,
    };
    name.ok_or_else(|| {
        format!(
            "unsupported Rust {} type in discovered signature",
            if result { "result" } else { "parameter" }
        )
    })
}

fn is_str(value: &Type) -> bool {
    matches!(value, Type::Path(path) if path.qself.is_none() && path.path.is_ident("str"))
}

fn reference_type(reference: &syn::TypeReference, result: bool) -> Option<String> {
    let prefix = if reference
        .lifetime
        .as_ref()
        .is_some_and(|name| name.ident == "static")
    {
        "&'static "
    } else {
        "&"
    };
    let access = if reference.mutability.is_some() {
        "mut "
    } else {
        ""
    };
    if access.is_empty() && is_str(&reference.elem) {
        return Some(format!("{prefix}str"));
    }
    let inner = scalar(&reference.elem, result).ok()?;
    (inner.starts_with('[') || inner.starts_with("Vec<"))
        .then(|| format!("{prefix}{access}{inner}"))
}

fn scalar_path(path: &TypePath, result: bool) -> Option<String> {
    if path.qself.is_some() {
        return None;
    }
    let parts: Vec<_> = path
        .path
        .segments
        .iter()
        .map(|part| part.ident.to_string())
        .collect();
    let name = parts.join("::");
    let last = path.path.segments.last()?;
    let generic = match name.as_str() {
        "Option" | "std::option::Option" | "core::option::Option" => Some("Option"),
        "Vec" | "std::vec::Vec" | "alloc::vec::Vec" => Some("Vec"),
        "Box" | "std::boxed::Box" | "alloc::boxed::Box" => Some("Box"),
        "Rc" | "std::rc::Rc" | "alloc::rc::Rc" => Some("Rc"),
        "Arc" | "std::sync::Arc" | "alloc::sync::Arc" => Some("Arc"),
        "Pin" | "std::pin::Pin" | "core::pin::Pin" => Some("Pin"),
        _ => None,
    };
    if let Some(generic) = generic {
        let PathArguments::AngleBracketed(arguments) = &last.arguments else {
            return None;
        };
        let [GenericArgument::Type(inner)] = arguments.args.iter().collect::<Vec<_>>()[..] else {
            return None;
        };
        let inner = scalar(inner, result).ok()?;
        if inner == "()" || (generic == "Option" && inner.starts_with("Option<")) {
            return None;
        }
        return Some(format!("{generic}<{inner}>"));
    }
    if path
        .path
        .segments
        .iter()
        .any(|part| !matches!(part.arguments, PathArguments::None))
    {
        return None;
    }
    if matches!(
        name.as_str(),
        "String" | "std::string::String" | "alloc::string::String"
    ) {
        return Some("String".into());
    }
    match name.as_str() {
        "Path" | "std::path::Path" => return Some("Path".into()),
        "OsStr" | "std::ffi::OsStr" => return Some("OsStr".into()),
        "CStr" | "std::ffi::CStr" | "core::ffi::CStr" => return Some("CStr".into()),
        _ => {}
    }
    let primitive = name
        .strip_prefix("std::primitive::")
        .or_else(|| name.strip_prefix("core::primitive::"))
        .unwrap_or(&name);
    matches!(
        primitive,
        "str"
            | "f64"
            | "f32"
            | "bool"
            | "char"
            | "i8"
            | "i16"
            | "i32"
            | "i64"
            | "i128"
            | "isize"
            | "u8"
            | "u16"
            | "u32"
            | "u64"
            | "u128"
            | "usize"
    )
    .then(|| primitive.to_owned())
}
