export function windowsIconSizes(bytes) {
  const header = bytes.readUInt32LE(0x3c);
  const optional = header + 24;
  const directories = optional + (bytes.readUInt16LE(optional) === 0x20b ? 112 : 96);
  const sectionTable = optional + bytes.readUInt16LE(header + 20);
  const sectionCount = bytes.readUInt16LE(header + 6);

  function fileOffset(rva) {
    for (let index = 0; index < sectionCount; index++) {
      const section = sectionTable + index * 40;
      const start = bytes.readUInt32LE(section + 12);
      const length = bytes.readUInt32LE(section + 16);
      if (rva >= start && rva - start < length) {
        return bytes.readUInt32LE(section + 20) + rva - start;
      }
    }
    throw new Error("PE resource data is outside the file");
  }

  const base = fileOffset(bytes.readUInt32LE(directories + 16));
  function child(offset, id) {
    const directory = base + offset;
    const names = bytes.readUInt16LE(directory + 12);
    const ids = bytes.readUInt16LE(directory + 14);
    for (let index = names; index < names + ids; index++) {
      const entry = directory + 16 + index * 8;
      if (bytes.readUInt32LE(entry) === id) return bytes.readUInt32LE(entry + 4) & 0x7fffffff;
    }
    throw new Error("Missing PE resource " + id);
  }

  const group = child(child(child(0, 14), 1), 0);
  const data = fileOffset(bytes.readUInt32LE(base + group));
  const count = bytes.readUInt16LE(data + 4);
  return Array.from({ length: count }, (_, index) => bytes[data + 6 + index * 14] || 256);
}
