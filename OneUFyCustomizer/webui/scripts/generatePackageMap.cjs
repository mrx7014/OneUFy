const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..', '..');
const assets = path.join(root, 'assets');
const output = path.join(__dirname, '..', 'src', 'data', 'packageMap.json');

function readPool(buffer, offset) {
  const count = buffer.readUInt32LE(offset + 8);
  const flags = buffer.readUInt32LE(offset + 16);
  const utf8 = (flags & 0x100) !== 0;
  const stringsStart = offset + buffer.readUInt32LE(offset + 20);
  const offsets = Array.from({ length: count }, (_, i) => buffer.readUInt32LE(offset + 28 + i * 4));
  return offsets.map((relative) => {
    let p = stringsStart + relative;
    if (utf8) {
      let length = buffer[p++];
      if (length & 0x80) { length = ((length & 0x7f) << 8) | buffer[p++]; }
      let byteLength = buffer[p++];
      if (byteLength & 0x80) { byteLength = ((byteLength & 0x7f) << 8) | buffer[p++]; }
      return buffer.subarray(p, p + byteLength).toString('utf8');
    }
    let length = buffer.readUInt16LE(p); p += 2;
    if (length & 0x8000) { length = ((length & 0x7fff) << 16) | buffer.readUInt16LE(p); p += 2; }
    return buffer.subarray(p, p + length * 2).toString('utf16le');
  });
}

function manifestPackage(buffer) {
  if (buffer.length < 16 || buffer.readUInt16LE(0) !== 0x0003) return null;
  const stringPoolSize = buffer.readUInt32LE(12);
  const strings = readPool(buffer, 8);
  let position = 8 + stringPoolSize;
  while (position + 8 <= buffer.length) {
    const type = buffer.readUInt16LE(position);
    const size = buffer.readUInt32LE(position + 4);
    if (!size) break;
    if (type === 0x0102 && position + 36 <= buffer.length) {
      const name = strings[buffer.readUInt32LE(position + 20)];
      const count = buffer.readUInt16LE(position + 28);
      if (name === 'manifest') {
        for (let i = 0; i < count; i++) {
          const attr = position + 36 + i * 20;
          const attrName = strings[buffer.readUInt32LE(attr + 4)];
          const raw = buffer.readInt32LE(attr + 8);
          const data = buffer.readUInt32LE(attr + 16);
          const value = raw !== -1 && strings[raw] !== undefined ? strings[raw] : strings[data];
          if (attrName === 'package') return value || null;
        }
      }
    }
    position += size;
  }
  return null;
}

const map = {};
for (const folder of ['IconPack', 'Wifi', 'Signal']) {
  const dir = path.join(assets, folder);
  if (!fs.existsSync(dir)) continue;
  for (const filename of fs.readdirSync(dir).filter((name) => /\.apk$/i.test(name))) {
    const apk = path.join(dir, filename);
    try {
      const manifest = execFileSync('unzip', ['-p', apk, 'AndroidManifest.xml'], { encoding: null, stdio: ['ignore', 'pipe', 'ignore'] });
      const packageName = manifestPackage(manifest);
      if (packageName) map[filename] = packageName;
      else console.warn(`[OneUFy] Package name not found: ${filename}`);
    } catch (error) {
      console.warn(`[OneUFy] Could not inspect ${filename}: ${error.message}`);
    }
  }
}

fs.writeFileSync(output, `${JSON.stringify(map, null, 2)}\n`);
console.log(`[OneUFy] Generated package map for ${Object.keys(map).length} APKs.`);
