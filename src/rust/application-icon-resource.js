export function iconResourceSource() {
  return `
const ICON_DIRECTORY_SIZE: usize = 6;
const ICON_ENTRY_SIZE: usize = 16;
const RT_ICON: u16 = 3;
const RT_GROUP_ICON: u16 = 14;

pub fn encode(icon: &[u8]) -> Result<Vec<u8>, &'static str> {
    let header = icon.get(..ICON_DIRECTORY_SIZE).ok_or("Truncated ICO header")?;
    if header[..4] != [0, 0, 1, 0] {
        return Err("Expected an ICO image");
    }
    let frame_count = u16::from_le_bytes([header[4], header[5]]);
    if frame_count == 0 {
        return Err("ICO image contains no frames");
    }
    let directory_end = ICON_DIRECTORY_SIZE + ICON_ENTRY_SIZE * usize::from(frame_count);
    let directory = icon.get(ICON_DIRECTORY_SIZE..directory_end).ok_or("Truncated ICO directory")?;
    let mut resources = Vec::new();
    append_resource(&mut resources, 0, 0, &[]);
    let mut group = header.to_vec();
    let mut frame_bytes = 0;
    for (index, entry) in directory.chunks_exact(ICON_ENTRY_SIZE).enumerate() {
        let size = u32::from_le_bytes(entry[8..12].try_into().unwrap()) as usize;
        let offset = u32::from_le_bytes(entry[12..16].try_into().unwrap()) as usize;
        let end = offset.checked_add(size).ok_or("Invalid ICO frame range")?;
        if offset < directory_end || size == 0 || size > icon.len() - frame_bytes {
            return Err("Invalid ICO frame range");
        }
        let frame = icon.get(offset..end).ok_or("Truncated ICO frame")?;
        frame_bytes += size;
        let id = (index + 1) as u16;
        append_resource(&mut resources, RT_ICON, id, frame);
        group.extend_from_slice(&entry[..12]);
        group.extend_from_slice(&id.to_le_bytes());
    }
    append_resource(&mut resources, RT_GROUP_ICON, 1, &group);
    Ok(resources)
}

fn append_resource(output: &mut Vec<u8>, kind: u16, id: u16, data: &[u8]) {
    output.extend_from_slice(&(data.len() as u32).to_le_bytes());
    output.extend_from_slice(&32_u32.to_le_bytes());
    // The type and name are numeric ordinals.
    for word in [0xffff, kind, 0xffff, id] {
        output.extend_from_slice(&word.to_le_bytes());
    }
    output.extend_from_slice(&[0; 16]);
    output.extend_from_slice(data);
    output.resize((output.len() + 3) & !3, 0);
}
`;
}
