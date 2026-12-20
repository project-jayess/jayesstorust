export function runtime_worker_transfer() {
  return `
enum WorkerValue {
    Null,
    Bool(bool),
    Number(f64),
    Text(String),
    Bytes(Vec<u8>),
    Array(Vec<Self>),
    Sequence(Vec<Self>),
    Record(Vec<(String, Self)>),
    Cancellation(JayessControlToken),
    Channel(Channel),
}

impl WorkerValue {
    fn copy(value: &V, handles: bool) -> Result<Self, &'static str> {
        Ok(match value {
            V::Null => Self::Null,
            V::Bool(flag) => Self::Bool(*flag),
            V::Number(number) => Self::Number(*number),
            V::Text(text) => Self::Text(text.to_string()),
            V::Bytes(_) => Self::Bytes(borrow_bytes(value).to_vec()),
            V::Array(items, false) => Self::Array(Self::copy_items(&items.borrow(), handles)?),
            V::Sequence(items) => Self::Sequence(Self::copy_items(items, handles)?),
            V::Record(record) => {
                let fields = record.borrow();
                Self::Record(record.keys.iter().map(|key| {
                    Self::copy(&fields[key], handles).map(|value| (key.clone(), value))
                }).collect::<Result<_, _>>()?)
            }
            V::Cancellation(token) if handles => Self::Cancellation(token.clone()),
            V::Channel(channel) if handles => Self::Channel(channel.clone()),
            _ => return Err("Expected transferable data"),
        })
    }

    fn copy_items(items: &[V], handles: bool) -> Result<Vec<Self>, &'static str> {
        items.iter().map(|value| Self::copy(value, handles)).collect()
    }

    fn restore(self) -> V {
        match self {
            Self::Null => V::Null,
            Self::Bool(flag) => V::Bool(flag),
            Self::Number(number) => V::Number(number),
            Self::Text(text) => V::text(text),
            Self::Bytes(bytes) => V::Bytes(Rc::new(RefCell::new(bytes))),
            Self::Array(items) => V::array(Self::restore_items(items)),
            Self::Sequence(items) => V::sequence(Self::restore_items(items)),
            Self::Record(fields) => V::record_entries(fields.into_iter().map(|(key, value)| (key, value.restore())).collect()),
            Self::Cancellation(token) => V::Cancellation(token),
            Self::Channel(channel) => V::Channel(channel),
        }
    }

    fn restore_items(items: Vec<Self>) -> Vec<V> {
        items.into_iter().map(Self::restore).collect()
    }
}
`;
}
