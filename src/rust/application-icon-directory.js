export function iconDirectorySource() {
  return `
use super::resource::{Icon, RT_GROUP_ICON, RT_ICON};

const DIRECTORY_HEADER: usize = 16;
const DIRECTORY_ENTRY: usize = 8;
const DATA_ENTRY: usize = 16;
const SUBDIRECTORY: u32 = 1 << 31;

pub fn encode(icon: &Icon<'_>) -> Result<(Vec<u8>, Vec<u32>), &'static str> {
    let group = [icon.group.as_slice()];
    let types = [(RT_ICON, icon.frames.as_slice()), (RT_GROUP_ICON, group.as_slice())];
    let mut section = Vec::new();
    let root = directory(&mut section, types.len());
    let mut leaves = Vec::new();
    for (type_index, (kind, resources)) in types.into_iter().enumerate() {
        let names = directory(&mut section, resources.len());
        entry(&mut section, root, type_index, u32::from(kind), names as u32 | SUBDIRECTORY);
        for (index, data) in resources.iter().enumerate() {
            let languages = directory(&mut section, 1);
            entry(&mut section, names, index, (index + 1) as u32, languages as u32 | SUBDIRECTORY);
            leaves.push((languages, *data));
        }
    }

    let data_entries = section.len();
    section.resize(data_entries + DATA_ENTRY * leaves.len(), 0);
    let mut relocations = Vec::with_capacity(leaves.len());
    for (index, (languages, data)) in leaves.into_iter().enumerate() {
        let position = data_entries + index * DATA_ENTRY;
        let offset = section.len();
        if data.len() > SUBDIRECTORY as usize - offset {
            return Err("Application icon resource section is too large");
        }
        entry(&mut section, languages, 0, 0, position as u32);
        write_u32(&mut section, position, offset as u32);
        write_u32(&mut section, position + 4, data.len() as u32);
        relocations.push(position as u32);
        section.extend_from_slice(data);
        section.resize((section.len() + 3) & !3, 0);
    }
    Ok((section, relocations))
}

fn directory(section: &mut Vec<u8>, count: usize) -> usize {
    let at = section.len();
    section.resize(at + DIRECTORY_HEADER + DIRECTORY_ENTRY * count, 0);
    section[at + 14..at + 16].copy_from_slice(&(count as u16).to_le_bytes());
    at
}

fn entry(section: &mut [u8], directory: usize, index: usize, id: u32, target: u32) {
    let at = directory + DIRECTORY_HEADER + DIRECTORY_ENTRY * index;
    write_u32(section, at, id);
    write_u32(section, at + 4, target);
}

fn write_u32(section: &mut [u8], at: usize, value: u32) {
    section[at..at + 4].copy_from_slice(&value.to_le_bytes());
}
`;
}
