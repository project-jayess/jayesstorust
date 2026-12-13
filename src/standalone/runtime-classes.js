export function runtime_classes() {
  return `
pub type ClassState = std::thread::LocalKey<RefCell<Option<ClassDefinition>>>;
pub type MethodCode = fn(V, Vec<V>) -> V;

pub struct ClassDefinition {
    names: ClassNames,
    fields: ClassFields,
}

pub struct ClassMethod {
    pub key: ClassKey,
    pub minimum: usize,
    pub maximum: isize,
    pub body: MethodCode,
}

pub struct Class {
    pub id: &'static str,
    pub name: &'static str,
    pub base: Option<&'static Class>,
    pub fields: &'static [ClassKey],
    pub methods: &'static [ClassMethod],
    pub static_fields: &'static [ClassKey],
    pub static_methods: &'static [ClassMethod],
    pub state: &'static ClassState,
    pub minimum: usize,
    pub maximum: isize,
    pub has_constructor: bool,
    pub constructor: MethodCode,
}

pub struct Instance {
    class: &'static Class,
    fields: ClassFields,
}

impl Class {
    fn lineage(&'static self) -> impl Iterator<Item = &'static Self> {
        std::iter::successors(Some(self), |class| class.base)
    }

    fn definition<T>(&self, read: impl FnOnce(&ClassDefinition) -> T) -> T {
        self.state.with_borrow(|state| {
            read(state.as_ref().unwrap_or_else(|| fault(&format!("Class '{}' read before initialization", self.name))))
        })
    }

    fn members(&self, class_side: bool) -> (&'static [ClassKey], &'static [ClassMethod]) {
        if class_side { (self.static_fields, self.static_methods) } else { (self.fields, self.methods) }
    }

    fn keys(&self, class_side: bool) -> impl Iterator<Item = ClassKey> {
        let (fields, methods) = self.members(class_side);
        fields.iter().copied().chain(methods.iter().map(|method| method.key))
            .chain((!class_side && self.has_constructor).then_some(ClassKey::Named("constructor")))
    }
}

pub fn begin_class(class: &'static Class, keys: Vec<ClassKeyInput>) -> V {
    let names = read_class_names(keys);
    check_class_keys(class, &names, false);
    check_class_keys(class, &names, true);
    let fields = ClassFields::default();
    fields.reserve(class, class.static_fields, &names);
    class.state.set(Some(ClassDefinition { names, fields }));
    V::Class(class)
}

pub fn class_value(class: &'static Class) -> V {
    class.definition(|_| ());
    V::Class(class)
}

pub fn initialize_instance(class: &'static Class, receiver: V, args: Vec<V>) {
    let count = args.len();
    if count < class.minimum || (class.maximum >= 0 && count > class.maximum as usize) {
        fault(&format!("Unsupported number of arguments to '{}'", class.name));
    }
    drop((class.constructor)(receiver, args));
}

pub fn new_instance(class: &'static Class, args: Vec<V>) -> V {
    scoped_call(|| {
        let fields = ClassFields::default();
        let chain: Vec<_> = class.lineage().collect();
        for owner in chain.into_iter().rev() {
            owner.definition(|definition| fields.reserve(owner, owner.fields, &definition.names));
        }
        let receiver = V::Instance(Rc::new(Instance { class, fields })).observed();
        initialize_instance(class, receiver.clone(), args);
        receiver
    })
}
`;
}
