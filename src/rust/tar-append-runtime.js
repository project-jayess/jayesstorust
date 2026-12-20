export const tarAppendRuntime = `
fn tar_append(
    builder: &mut jayess_tar::Builder<Vec<u8>>, path: &str, directory: bool, mode: f64, mtime: f64, data: &[u8],
) -> std::io::Result<()> {
    if !valid_path(path) { return Err(std::io::Error::other("invalid entry path")); }
    if !(0.0..=4095.0).contains(&mode) || mode.fract() != 0.0 ||
        !(0.0..=9_007_199_254_740_991.0).contains(&mtime) || mtime.fract() != 0.0 {
        return Err(std::io::Error::other("invalid mode or modification time"));
    }
    let mut header = jayess_tar::Header::new_ustar();
    header.set_path(path)?;
    header.set_mode(mode as u32);
    header.set_mtime(mtime as u64);
    header.set_size(data.len() as u64);
    header.set_entry_type(if directory { jayess_tar::EntryType::Directory } else { jayess_tar::EntryType::Regular });
    header.set_cksum();
    builder.append(&header, data)
}
`;
