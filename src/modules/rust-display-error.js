import { rustCowContent } from "./rust-cow-type.js";
import { rustSharedPointer } from "./rust-shared-pointer.js";
import { splitRustTypeList } from "./rust-tuple-types.js";

const textErrors = new Set(["String", "std::string::String"]);
const standardErrors = new Set([
  "fmt::Error", "num::ParseIntError", "num::ParseFloatError",
  "num::TryFromIntError", "str::ParseBoolError", "str::Utf8Error",
  "cell::BorrowError", "cell::BorrowMutError",
]);
const stdErrors = new Set([
  "env::VarError", "ffi::FromVecWithNulError", "ffi::IntoStringError", "ffi::NulError",
  "io::Error", "path::StripPrefixError", "string::FromUtf8Error", "string::FromUtf16Error",
  "time::SystemTimeError",
]);

export function isRustDisplayError(type) {
  if (textErrors.has(type) || rustCowContent(type) === "str") return true;
  const [, library, name] = /^(?:::)?(std|core)::(.+)$/u.exec(type) ?? [];
  if (standardErrors.has(name) || (library === "std" && stdErrors.has(name))) return true;
  const lockError = library === "std" && /^sync::(?:PoisonError|TryLockError)<(.+)>$/u.exec(name);
  if (lockError) return splitRustTypeList(lockError[1])?.length === 1;

  const reference = /^&(?:'static )?(.+)$/u.exec(type)?.[1];
  const boxed = /^Box<(.+)>$/u.exec(type)?.[1];
  const inner = reference ?? boxed ?? rustSharedPointer(type)?.inner;
  return Boolean(inner && (inner === "str" || isRustErrorObject(inner) || isRustDisplayError(inner)));
}

function isRustErrorObject(type) {
  const target = type.startsWith("(dyn ") && type.endsWith(")") ? type.slice(1, -1) : type;
  const object = /^dyn (?:::)?(?:std|core)::error::Error((?:\s*\+\s*(?:Send|Sync|'static))*)$/u.exec(target);
  if (!object) return false;
  const bounds = object[1].split("+").slice(1).map((bound) => bound.trim());
  return new Set(bounds).size === bounds.length;
}
