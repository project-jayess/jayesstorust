export function runtime_class_keys() {
  return `
#[derive(Clone, Copy)]
pub enum ClassKey {
    Named(&'static str),
    Computed(usize),
}

pub type ClassKeyInput = (usize, V, &'static [&'static str]);
type ClassNames = BTreeMap<usize, SelectedClassName>;

struct SelectedClassName {
    name: Rc<str>,
    choices: &'static [&'static str],
}

impl ClassKey {
    fn private(self) -> bool {
        matches!(self, Self::Named(name) if name.starts_with('#'))
    }

    fn computed(self) -> bool { matches!(self, Self::Computed(_)) }

    fn unbounded(self, names: &ClassNames) -> bool {
        matches!(self, Self::Computed(index) if names[&index].choices.is_empty())
    }

    fn selected(self, names: &ClassNames) -> &str {
        match self {
            Self::Named(name) => name,
            Self::Computed(index) => &names[&index].name,
        }
    }

    fn possibilities(self, names: &ClassNames) -> impl Iterator<Item = &str> {
        let selected = self.selected(names);
        let choices = match self {
            Self::Named(_) => &[],
            Self::Computed(index) => names[&index].choices,
        };
        std::iter::once(selected).chain(choices.iter().copied().filter(move |name| *name != selected))
    }

    fn matches(self, owner: &'static Class, key: &str, private: bool) -> bool {
        if self.private() != private { return false; }
        match self {
            Self::Named(name) => name == key,
            Self::Computed(_) => owner.definition(|definition| self.selected(&definition.names) == key),
        }
    }
}

fn has_unbounded_fields(class: &'static Class) -> bool {
    class.lineage().any(|owner| owner.definition(|definition|
        owner.fields.iter().any(|key| key.unbounded(&definition.names))))
}

fn read_class_names(inputs: Vec<ClassKeyInput>) -> ClassNames {
    inputs.into_iter().map(|(index, value, choices)| {
        let V::Text(name) = value else { fault("Computed class name requires string values"); };
        (index, SelectedClassName { name, choices })
    }).collect()
}

fn check_class_keys(class: &'static Class, own_names: &ClassNames, class_side: bool) {
    if !class.lineage().any(|owner| owner.keys(class_side).any(ClassKey::computed)) { return; }
    let mut occupied = BTreeMap::<String, (&Class, bool)>::new();
    for owner in class.lineage() {
        let mut reserve = |names: &ClassNames| {
            for key in owner.keys(class_side).filter(|key| !key.private()) {
                for name in key.possibilities(names) {
                    if let Some((previous, computed)) = occupied.insert(name.to_owned(), (owner, key.computed())) {
                        if std::ptr::eq(previous, owner) {
                            fault(&format!("Duplicate computed class member '{name}'"));
                        }
                        if computed || key.computed() {
                            fault(&format!("Computed class name '{name}' overlaps an inherited member"));
                        }
                    }
                }
            }
        };
        if std::ptr::eq(owner, class) { reserve(own_names); }
        else { owner.definition(|definition| reserve(&definition.names)); }
    }
}
`;
}
