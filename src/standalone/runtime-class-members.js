export function runtime_class_members() {
  return `
enum DeclaredMember {
    Field(&'static Class),
    Method(&'static Class, &'static ClassMethod),
}

fn class_of(value: &V) -> &'static Class {
    match value {
        V::Class(class) => class,
        V::Instance(instance) => instance.class,
        _ => fault("Expected a class receiver"),
    }
}

fn declared_member(owner: &'static Class, key: &str, class_side: bool, private: bool) -> Option<DeclaredMember> {
    let (fields, methods) = owner.members(class_side);
    if fields.iter().any(|field| field.matches(owner, key, private)) { return Some(DeclaredMember::Field(owner)); }
    methods.iter().find(|method| method.key.matches(owner, key, private)).map(|method| DeclaredMember::Method(owner, method))
}

fn find_class_member(receiver: &V, class: &'static Class, key: &str, private: bool) -> Option<DeclaredMember> {
    let class_side = matches!(receiver, V::Class(_));
    if private {
        let actual = class_of(receiver);
        let branded = if class_side { std::ptr::eq(actual, class) }
            else { actual.lineage().any(|owner| std::ptr::eq(owner, class)) };
        if !branded { fault(&format!("Receiver does not belong to private member '{key}'")); }
        return declared_member(class, key, class_side, true);
    }
    class.lineage().find_map(|owner| declared_member(owner, key, class_side, false))
}

fn missing_class_member(key: &str) -> ! {
    fault(&format!("Unknown class member '{key}'"))
}

fn class_fields<T>(receiver: &V, owner: &'static Class, action: impl FnOnce(&ClassFields) -> T) -> T {
    match receiver {
        V::Instance(instance) => action(&instance.fields),
        V::Class(_) => owner.definition(|definition| action(&definition.fields)),
        _ => fault("Expected a class receiver"),
    }
}

fn read_class_member(receiver: V, class: &'static Class, key: &str, private: bool) -> V {
    match find_class_member(&receiver, class, key, private) {
        Some(DeclaredMember::Field(owner)) => class_fields(&receiver, owner, |fields| {
            fields.read(key, private.then_some(owner)).unwrap_or(V::Null)
        }),
        Some(DeclaredMember::Method(owner, method)) => {
            let receiver = if matches!(receiver, V::Class(_)) { class_value(owner) } else { receiver };
            V::bound_method(receiver, method, key)
        }
        None if !private && class.lineage().any(|owner|
            owner.keys(matches!(&receiver, V::Class(_))).any(ClassKey::computed)) => V::Null,
        None => missing_class_member(key),
    }
}

pub fn read_super(receiver: V, base: &'static Class, key: V) -> V {
    read_class_member(receiver, base, text(&key), false)
}

pub fn read_private(receiver: V, owner: &'static Class, key: V) -> V {
    read_class_member(receiver, owner, text(&key), true)
}

fn write_class_member(receiver: &V, class: &'static Class, key: &str, incoming: V, private: bool) {
    let target = find_class_member(receiver, class, key, private).unwrap_or_else(|| missing_class_member(key));
    let DeclaredMember::Field(owner) = target else {
        fault(&format!("Cannot assign to class method '{key}'"));
    };
    check_write(receiver, &incoming);
    class_fields(receiver, owner, |fields| fields.set(key, private.then_some(owner), incoming, None));
}

pub fn write_private(receiver: V, owner: &'static Class, key: V, incoming: V) {
    write_class_member(&receiver, owner, text(&key), incoming, true);
}

pub fn init_class_field(receiver: &V, owner: &'static Class, key: ClassKey, kind: &'static str, value: V) {
    check_write(receiver, &value);
    owner.definition(|definition| {
        class_fields(receiver, owner, |fields| fields.set(key.selected(&definition.names), key.private().then_some(owner), value, Some(kind)));
    });
}
`;
}
