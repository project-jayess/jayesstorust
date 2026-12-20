import { join } from "jayess:array";
import { kvStorage, kvWrite } from "../rust/kv-storage.js";
import { kvDirectoryRuntime } from "../rust/kv-directory-runtime.js";

export function runtimeKvPredicate() {
  return `pub fn kv_isStore(args: Vec<V>) -> V { V::Bool(value_kind(&args[0]) == "kvHandle") }`;
}

export function runtimeKv(alias) {
  return join(["\nmod kv_runtime {\nuse super::*;\nuse ", alias, " as jayess_cap_std;\n",
    kvStorage, kvDirectoryRuntime, kvWrite, `
fn store(value: &V) -> Rc<jayess_cap_std::fs::Dir> { native_payload(value, "kvHandle") }

fn in_store(args: &[V], operation: &str, run: impl FnOnce(&jayess_cap_std::fs::Dir, &str) -> io::Result<V>) -> V {
    let file = io_result(kv_filename(text(&args[1])), operation);
    io_result(run(&store(&args[0]), &file), operation)
}

pub fn kv_open(args: Vec<V>) -> V {
    empty_options(args.get(1), "kv.open");
    V::native_value("kvHandle", io_result(kv_directory(text(&args[0])), "kv.open"))
}

pub fn kv_getSync(args: Vec<V>) -> V {
    in_store(&args, "kv.getSync", |dir, file| Ok(kv_read(dir, file)?
        .map_or(V::Null, |text| json_parse(vec![V::text(text)]))))
}

pub fn kv_hasSync(args: Vec<V>) -> V { in_store(&args, "kv.hasSync", |dir, file| kv_has_file(dir, file).map(V::Bool)) }
pub fn kv_deleteKeySync(args: Vec<V>) -> V { in_store(&args, "kv.deleteKeySync", |dir, file| kv_delete(dir, file).map(V::Bool)) }

pub fn kv_setSync(args: Vec<V>) -> V {
    in_store(&args, "kv.setSync", |dir, file| {
        let value = write_json(&args[2], 0);
        replace(dir, file, text(&value).as_bytes())?;
        Ok(V::Null)
    })
}

pub fn kv_keysSync(args: Vec<V>) -> V {
    let keys = io_result(kv_list_keys(&store(&args[0])), "kv.keysSync");
    V::sequence(keys.into_iter().map(V::text).collect())
}

macro_rules! deferred_store {
    ($($async:ident => $sync:ident),+ $(,)?) => {
        $(pub fn $async(args: Vec<V>) -> V { captured_task(args, |args| async move { $sync(args) }) })+
    };
}
deferred_store! {
    kv_get => kv_getSync, kv_has => kv_hasSync, kv_deleteKey => kv_deleteKeySync,
    kv_set => kv_setSync, kv_keys => kv_keysSync,
}
}
pub use self::kv_runtime::*;
`], "");
}
