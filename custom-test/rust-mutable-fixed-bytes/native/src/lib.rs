pub fn rewrite(packet: Option<&mut [u8; 2]>) -> Option<&mut [u8; 2]> {
    if let Some(packet) = packet {
        packet[0] = 42;
        Some(packet)
    } else {
        None
    }
}

pub fn tail(packet: &mut Vec<u8>) -> &mut [u8] {
    packet.push(7);
    &mut packet[1..]
}
