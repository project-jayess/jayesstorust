const installRust = "Install a Rust toolchain from https://rust-lang.org/tools/install/, reopen your terminal, and verify with cargo --version and rustc --version.";

export function cargoErrorMessage(error) {
  const detail = error.stderr?.trim() || error.message;
  if (error.code === "ENOENT") {
    return `Native compilation needs Rust. Cargo executable was not found on PATH. ${installRust}`;
  }
  if (/no default toolchain|a default wasn't specified|toolchain .+ is not installed|no (?:such|installed) toolchain/i.test(detail)
      || (/could not execute process.*\brustc\b/i.test(detail) && /no such file|cannot find the file|os error 2/i.test(detail))) {
    return `Native compilation needs a working Rust toolchain. ${installRust}\n\n${detail}`;
  }
  return `Cargo build failed: ${detail}`;
}
