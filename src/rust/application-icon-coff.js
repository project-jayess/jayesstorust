export function iconCoffSource() {
  return `
use super::{directory, resource::Icon};

const RAW_DATA: u32 = 20 + 40;
const SECTION_NAME: &[u8; 8] = b".rsrc\\0\\0\\0";
const INITIALIZED_READ_ONLY_DATA: u32 = 0x4030_0040;

pub fn encode(icon: &Icon<'_>, arch: &str) -> Result<Vec<u8>, &'static str> {
    // Each machine uses its own image-relative 32-bit relocation type.
    let (machine, rva) = match arch {
        "x86" => (0x014c_u16, 0x0007_u16),
        "x86_64" => (0x8664, 0x0003),
        "aarch64" => (0xaa64, 0x0002),
        _ => return Err("Unsupported Windows GNU icon target architecture"),
    };
    let (section, relocations) = directory::encode(icon)?;
    let count = u16::try_from(relocations.len()).map_err(|_| "Too many icon resources")?;
    let size = section.len() as u32;
    let relocation_table = RAW_DATA + size;
    let symbol_table = relocation_table + 10 * u32::from(count);

    let mut object = Vec::new();
    word(&mut object, machine);
    word(&mut object, 1);
    for value in [0, symbol_table, 2] { dword(&mut object, value); }
    word(&mut object, 0);
    word(&mut object, 0);

    object.extend_from_slice(SECTION_NAME);
    for value in [0, 0, size, RAW_DATA, relocation_table, 0] { dword(&mut object, value); }
    word(&mut object, count);
    word(&mut object, 0);
    dword(&mut object, INITIALIZED_READ_ONLY_DATA);
    object.extend_from_slice(&section);
    for offset in relocations {
        dword(&mut object, offset);
        dword(&mut object, 0); // Section symbol index
        word(&mut object, rva);
    }

    // Static section symbol with one auxiliary section definition.
    object.extend_from_slice(SECTION_NAME);
    dword(&mut object, 0);
    word(&mut object, 1);
    word(&mut object, 0);
    object.extend_from_slice(&[3, 1]);
    dword(&mut object, size);
    word(&mut object, count);
    word(&mut object, 0);
    dword(&mut object, 0);
    word(&mut object, 1);
    object.extend_from_slice(&[0; 4]);
    dword(&mut object, 4); // Empty string table, including its length
    Ok(object)
}

fn word(output: &mut Vec<u8>, value: u16) {
    output.extend_from_slice(&value.to_le_bytes());
}

fn dword(output: &mut Vec<u8>, value: u32) {
    output.extend_from_slice(&value.to_le_bytes());
}
`;
}
