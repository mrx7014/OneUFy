import type { OverlayItem } from '../types';
import { execCommand, isKsuEnvironment } from './ksuBridge';
import { parseVectorXml } from './dynamicVectorParser';
import type { ExtractedVector } from './dynamicVectorParser';

const memoryCache = new Map<string, string | null>();

function xmlEscape(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[char] || char));
}

function vectorToDataUrl(vector: ExtractedVector): string {
  const paths = vector.paths.map((path) => {
    const fill = path.fill === 'none' ? 'none' : '#8fb8ff';
    const stroke = path.stroke === 'none' ? 'none' : '#8fb8ff';
    const attrs = [`d="${xmlEscape(path.d)}"`, `fill="${fill}"`, `stroke="${stroke}"`];
    if (path.strokeWidth) attrs.push(`stroke-width="${path.strokeWidth}"`);
    if (path.strokeLineCap) attrs.push(`stroke-linecap="${path.strokeLineCap}"`);
    if (path.strokeLineJoin) attrs.push(`stroke-linejoin="${path.strokeLineJoin}"`);
    if (path.fillOpacity !== undefined) attrs.push(`fill-opacity="${path.fillOpacity}"`);
    if (path.strokeOpacity !== undefined) attrs.push(`stroke-opacity="${path.strokeOpacity}"`);
    return `<path ${attrs.join(' ')}/>`;
  }).join('');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${xmlEscape(vector.viewBox)}">${paths}</svg>`)}`;
}

export async function getApkIconDataUrl(item: OverlayItem): Promise<string | null> {
  const key = `${item.folderName}/${item.filename}`;
  if (memoryCache.has(key)) return memoryCache.get(key) || null;
  try {
    const saved = localStorage.getItem(`oneufy_vector_icon_${key}`);
    if (saved) { memoryCache.set(key, saved); return saved; }
  } catch { /* Ignore storage errors. */ }
  if (!isKsuEnvironment()) { memoryCache.set(key, null); return null; }

  const script = `
MODDIR="/data/adb/modules/OneUFy"
[ ! -d "$MODDIR" ] && MODDIR="/data/adb/modules_update/OneUFy"
APK="$MODDIR/assets/${item.folderName}/${item.filename}"
[ ! -f "$APK" ] && exit 0
ZIP_LIST=$(unzip -l "$APK" 2>/dev/null | awk '{print $NF}')
for PATTERN in \
  'px_ic_mobile_[0-9]+_[0-9]+_bar\\.xml' \
  'px_ic_wifi_[0-9]+(_error)?\\.xml' \
  'px_ic_[^/]+\\.xml' \
  'px_stat_sys_[^/]+\\.xml' \
  '(stat_sys_signal|stat_sys_wifi_signal)_[0-9]+\\.xml'; do
  printf '%s\\n' "$ZIP_LIST" | grep -E "^res/(drawable|mipmap)(-[^/]*)?/$PATTERN$" | grep -v '/px_blank\\.xml$' | sort | head -n 8
done | awk '!seen[$0]++' | while IFS= read -r DRAWABLE; do
  echo "ONEUFY_RESOURCE=$DRAWABLE"
  unzip -p "$APK" "$DRAWABLE" 2>/dev/null | base64 | tr -d '\\r\\n'
  echo
done
`;
  try {
    const result = await execCommand(script);
    let dataUrl: string | null = null;
    for (const candidate of result.stdout.split('ONEUFY_RESOURCE=').slice(1)) {
      const newline = candidate.indexOf('\n');
      if (newline < 0) continue;
      const encoded = candidate.slice(newline + 1).trim().split('\n')[0];
      if (!encoded) continue;
      try {
        const binary = atob(encoded);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const vector = parseVectorXml(bytes);
        if (vector) { dataUrl = vectorToDataUrl(vector); break; }
      } catch { /* Try the next resource. */ }
    }
    memoryCache.set(key, dataUrl);
    if (dataUrl) { try { localStorage.setItem(`oneufy_vector_icon_${key}`, dataUrl); } catch { /* Ignore quota errors. */ } }
    return dataUrl;
  } catch (error) {
    console.warn('[OneUFy] Status icon extraction failed:', error);
    memoryCache.set(key, null);
    return null;
  }
}
