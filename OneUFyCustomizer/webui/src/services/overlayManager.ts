import { OverlayCategory, SectionState, DeviceInfo, OverlayItem, AssetFolder } from '../types';
import { SECTION_CONFIGS, getItemsForOneUiVersion } from '../data/overlayData';
import { formatApkDisplayName } from './nameFormatter';
import { execCommand, isKsuEnvironment, showSystemToast } from './ksuBridge';

const MOD_DIR_SCRIPT = `
MODDIR="/data/adb/modules/OneUFy"
if [ ! -d "$MODDIR" ] && [ -d "/data/adb/modules_update/OneUFy" ]; then
  MODDIR="/data/adb/modules_update/OneUFy"
fi
`;

const CATEGORY_FOLDER: Record<OverlayCategory, AssetFolder> = {
  icons: 'IconPack',
  wifi: 'Wifi',
  signal: 'Signal',
};

function itemFromFile(category: OverlayCategory, filename: string): OverlayItem {
  const folderName = CATEGORY_FOLDER[category];
  const name = formatApkDisplayName(filename);
  return {
    id: filename.replace(/\.apk$/i, ''),
    name,
    category,
    filename,
    folderName,
    description: `LSPosed ${category === 'icons' ? 'icon pack' : `${category} icon`} application`,
    previewVariant: filename.replace(/\.apk$/i, ''),
  };
}

export async function rebootDevice(): Promise<void> {
  if (isKsuEnvironment()) {
    showSystemToast('Rebooting device...');
    await execCommand('/system/bin/svc power reboot || reboot');
  } else {
    showSystemToast('Simulating device reboot...');
    console.log('[OneUFy Mock] Reboot triggered');
  }
}

export async function restartSystemUi(): Promise<void> {
  if (!isKsuEnvironment()) {
    console.log('[OneUFy Mock] SystemUI restarted');
    return;
  }
  showSystemToast('Restarting SystemUI...');
  await execCommand('killall com.android.systemui 2>/dev/null || pkill -f com.android.systemui 2>/dev/null || true');
}

function decodeOneUiVersion(oneUiRaw: string, sepRaw: string): { display: string; numeric: number } {
  const oneUiNum = parseInt(oneUiRaw, 10);
  if (!isNaN(oneUiNum) && oneUiNum > 0) {
    if (oneUiNum >= 10000) {
      const major = Math.floor(oneUiNum / 10000);
      const rem = oneUiNum % 10000;
      const minor = rem >= 5000 || rem >= 500 ? 5 : rem > 0 ? (Math.floor(rem / 1000) || 1) : 0;
      return { display: `One UI ${major}.${minor}`, numeric: major + minor / 10 };
    }
    const parsed = parseFloat(oneUiRaw);
    return { display: `One UI ${oneUiRaw}`, numeric: !isNaN(parsed) ? parsed : 7.0 };
  }
  const sep = parseInt(sepRaw, 10);
  if (!isNaN(sep) && sep > 90000) {
    const major = Math.floor((sep - 90000) / 10000);
    const rem = (sep - 90000) % 10000;
    const minor = rem >= 5000 || rem === 500 ? 5 : rem > 0 ? (Math.floor(rem / 1000) || 1) : 0;
    return { display: `One UI ${major}.${minor}`, numeric: major + minor / 10 };
  }
  return { display: 'One UI 7.0', numeric: 7.0 };
}

export async function getDeviceInfo(): Promise<DeviceInfo> {
  const brandRes = await execCommand('getprop ro.product.brand; getprop ro.product.manufacturer');
  const modelRes = await execCommand('getprop ro.product.model; getprop ro.product.device; getprop ro.product.marketname');
  const androidRes = await execCommand('getprop ro.build.version.release');
  const sdkRes = await execCommand('getprop ro.build.version.sdk');
  const sepRes = await execCommand('getprop ro.build.version.sep');
  const oneUiRes = await execCommand('getprop ro.build.version.oneui');
  const brand = brandRes.stdout.split('\n')[0].trim() || 'Samsung';
  const model = modelRes.stdout.split('\n').map((l) => l.trim()).filter(Boolean)[0] || 'Galaxy S24 Ultra';
  const androidVer = androidRes.stdout.trim() || '15';
  const sdkVer = sdkRes.stdout.trim() || '35';
  const decoded = decodeOneUiVersion(oneUiRes.stdout.trim(), sepRes.stdout.trim());
  let rootBackend = 'Preview Environment';
  if (isKsuEnvironment()) {
    const rootRes = await execCommand('which apd 2>/dev/null; which magisk 2>/dev/null; which su 2>/dev/null');
    rootBackend = rootRes.stdout.includes('apd') ? 'APatch' : rootRes.stdout.includes('magisk') ? 'Magisk' : 'KernelSU';
  }
  const propRes = await execCommand(`${MOD_DIR_SCRIPT}[ -f "$MODDIR/module.prop" ] && grep '^version=' "$MODDIR/module.prop" | head -n 1 | cut -d= -f2`);
  const moduleVersion = propRes.stdout.trim() || 'v1.0.0';
  return {
    model, brand, androidVersion: `v${androidVer} (API ${sdkVer})`, oneUiVersion: decoded.display,
    oneUiNumeric: decoded.numeric, moduleVersion,
    isSamsung: brand.toLowerCase().includes('samsung') || model.toLowerCase().includes('sm-'), rootBackend,
  };
}

export async function loadCategoryItems(_isOneUi7Plus: boolean): Promise<Record<OverlayCategory, OverlayItem[]>> {
  const result: Record<OverlayCategory, OverlayItem[]> = { icons: [], wifi: [], signal: [] };
  const script = `${MOD_DIR_SCRIPT}
for DIR in IconPack Wifi Signal; do
  echo "---\${DIR}_FILES---"
  ls -1 "$MODDIR/assets/$DIR" 2>/dev/null | grep -i '\\.apk$'
done`;
  try {
    const res = await execCommand(script);
    let category: OverlayCategory | null = null;
    const markerMap: Record<string, OverlayCategory> = { IconPack: 'icons', Wifi: 'wifi', Signal: 'signal' };
    for (const raw of res.stdout.split('\n')) {
      const line = raw.trim();
      const marker = line.match(/^---(IconPack|Wifi|Signal)_FILES---$/);
      if (marker) { category = markerMap[marker[1]]; continue; }
      if (category && line.toLowerCase().endsWith('.apk')) result[category].push(itemFromFile(category, line));
    }
    (Object.keys(result) as OverlayCategory[]).forEach((cat) => result[cat].sort((a, b) => a.name.localeCompare(b.name)));
  } catch (e) {
    console.warn('[OneUFy] APK scan failed:', e);
  }
  return result;
}

export async function getSectionsState(loadedItems: Record<OverlayCategory, OverlayItem[]>): Promise<Record<OverlayCategory, SectionState>> {
  const result = {} as Record<OverlayCategory, SectionState>;
  for (const config of SECTION_CONFIGS) {
    const items = loadedItems[config.category];
    result[config.category] = { category: config.category, enabled: false, selectedId: items[0]?.id || null,
      selectedName: items[0]?.name || null, selectedFilename: items[0]?.filename || null, itemCount: items.length };
  }
  const script = `${MOD_DIR_SCRIPT}
for DIR in IconPack Wifi Signal; do
  [ -f "$MODDIR/assets/$DIR/.on" ] && echo "${'${DIR}'}_ON=1"
  [ -f "$MODDIR/assets/$DIR/.selected" ] && echo "${'${DIR}'}_SEL=$(cat "$MODDIR/assets/$DIR/.selected")"
done`;
  const res = await execCommand(script);
  const keyMap: Record<string, OverlayCategory> = { IconPack: 'icons', Wifi: 'wifi', Signal: 'signal' };
  for (const raw of res.stdout.split('\n')) {
    const line = raw.trim();
    const m = line.match(/^(IconPack|Wifi|Signal)_(ON|SEL)=(.*)$/);
    if (!m) continue;
    const cat = keyMap[m[1]];
    if (m[2] === 'ON') result[cat].enabled = true;
    else {
      const item = loadedItems[cat].find((i) => i.filename.toLowerCase() === m[3].trim().toLowerCase());
      if (item) { result[cat].selectedId = item.id; result[cat].selectedName = item.name; result[cat].selectedFilename = item.filename; }
    }
  }
  return result;
}

export type ActivationStatus = 'activated' | 'cli-missing' | 'cli-disabled' | 'package-not-found';

async function installAndActivateItem(item: OverlayItem): Promise<ActivationStatus> {
  // The APKs use one package per style: com.oneufy.<style>.iconpack or .signal.
  const style = item.filename.replace(/^OneUFy-/i, '').replace(/\.apk$/i, '').replace(/-(?:IconPack|Iconpack|Signal)$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
  const suffix = item.category === 'icons' ? 'iconpack' : item.category;
  const safePackage = `com.oneufy.${style}.${suffix}`;
  const script = `${MOD_DIR_SCRIPT}
APK="$MODDIR/assets/${item.folderName}/${item.filename}"
if [ ! -f "$APK" ]; then echo "APK_NOT_FOUND"; exit 1; fi
PM_OUTPUT=$(pm install -r -d "$APK" 2>&1)
PM_CODE=$?
if [ "$PM_CODE" -ne 0 ]; then echo "APK_INSTALL_ERROR"; echo "$PM_OUTPUT"; exit 1; fi
PKG="${safePackage}"
if [ -z "$PKG" ]; then echo "LSPOSED_PACKAGE_NOT_FOUND"; exit 0; fi
CLI=""
if [ -x "/data/adb/lspd/cli" ]; then CLI="/data/adb/lspd/cli"; elif [ -x "/data/adb/lspd/bin/cli" ]; then CLI="/data/adb/lspd/bin/cli"; fi
if [ -z "$CLI" ]; then echo "LSPOSED_CLI_MISSING"; exit 0; fi
MODULE_RESULT=$("$CLI" modules enable "$PKG" 2>&1)
if [ $? -ne 0 ]; then echo "$MODULE_RESULT"; echo "LSPOSED_CLI_DISABLED"; exit 0; fi
SCOPE_RESULT=$("$CLI" scope set "$PKG" com.android.systemui/0 2>&1)
if [ $? -ne 0 ]; then echo "$SCOPE_RESULT"; echo "LSPOSED_CLI_DISABLED"; exit 0; fi
echo "LSPOSED_ACTIVATED"
echo "LSPOSED_PACKAGE=$PKG"`;
  const res = await execCommand(script);
  if (/APK_NOT_FOUND|APK_INSTALL_ERROR/i.test(res.stdout + res.stderr)) {
    throw new Error((res.stdout || res.stderr || 'APK installation failed').trim());
  }
  if (res.stdout.includes('LSPOSED_PACKAGE_NOT_FOUND')) return 'package-not-found';
  if (res.stdout.includes('LSPOSED_CLI_MISSING')) return 'cli-missing';
  if (res.stdout.includes('LSPOSED_CLI_DISABLED')) return 'cli-disabled';
  return 'activated';
}

async function writeSelection(item: OverlayItem, enabled: boolean): Promise<void> {
  const script = `${MOD_DIR_SCRIPT}
mkdir -p "$MODDIR/assets/${item.folderName}"
echo "${item.filename}" > "$MODDIR/assets/${item.folderName}/.selected"
${enabled ? `touch "$MODDIR/assets/${item.folderName}/.on"` : `rm -f "$MODDIR/assets/${item.folderName}/.on"`}`;
  const res = await execCommand(script);
  if (res.errno !== 0) throw new Error(res.stderr || 'Failed to save selection');
}

export async function toggleSection(category: OverlayCategory, enabled: boolean, currentStates: Record<OverlayCategory, SectionState>, loadedItems: Record<OverlayCategory, OverlayItem[]>): Promise<{ success: boolean; updatedStates: Record<OverlayCategory, SectionState>; activationStatus: ActivationStatus }> {
  const state = currentStates[category];
  const item = loadedItems[category].find((i) => i.id === state.selectedId) || loadedItems[category][0];
  if (!item) throw new Error('No APKs found in this category');
  const activationStatus = enabled ? await installAndActivateItem(item) : 'activated';
  await writeSelection(item, enabled);
  const updatedStates = { ...currentStates, [category]: { ...state, enabled, selectedId: item.id, selectedName: item.name, selectedFilename: item.filename } };
  if (enabled) await restartSystemUi();
  return { success: true, updatedStates, activationStatus };
}

export async function selectOverlayItem(item: OverlayItem, currentStates: Record<OverlayCategory, SectionState>, loadedItems: Record<OverlayCategory, OverlayItem[]>): Promise<{ success: boolean; updatedStates: Record<OverlayCategory, SectionState>; activationStatus: ActivationStatus }> {
  const activationStatus = await installAndActivateItem(item);
  await writeSelection(item, true);
  const updatedStates = { ...currentStates, [item.category]: { ...currentStates[item.category], enabled: true, selectedId: item.id, selectedName: item.name, selectedFilename: item.filename } };
  await restartSystemUi();
  return { success: true, updatedStates, activationStatus };
}


/** Uninstall all OneUFy style packages and clear saved state. */
export async function uninstallAllStyles(): Promise<{ removed: number; failed: number }> {
  if (!isKsuEnvironment()) {
    console.log('[OneUFy Mock] Uninstall all OneUFy style packages');
    return { removed: 0, failed: 0 };
  }

  const script = `${MOD_DIR_SCRIPT}
REMOVED=0
FAILED=0
for PKG in $(pm list packages 2>/dev/null | sed 's/^package://' | grep -E '^com\\.oneufy\\.[a-z0-9.]+\\.(iconpack|signal)$'); do
  if pm uninstall "$PKG" >/dev/null 2>&1; then echo "REMOVED=$PKG"; REMOVED=$((REMOVED + 1)); else echo "FAILED=$PKG"; FAILED=$((FAILED + 1)); fi
done
for DIR in IconPack Wifi Signal; do rm -f "$MODDIR/assets/$DIR/.on" "$MODDIR/assets/$DIR/.selected"; done
echo "COUNTS=$REMOVED,$FAILED"`;
  const res = await execCommand(script);
  if (res.errno !== 0) throw new Error(res.stderr || res.stdout || 'Cleanup command failed');
  await restartSystemUi();
  const match = res.stdout.match(/COUNTS=(\\d+),(\\d+)/);
  return { removed: match ? Number(match[1]) : 0, failed: match ? Number(match[2]) : 0 };
}

export interface VectorStatus {
  cliPath: string | null;
  framework: string;
  modules: string[];
}

function packageNameForItem(item: OverlayItem): string {
  const style = item.filename.replace(/^OneUFy-/i, '').replace(/\.apk$/i, '').replace(/-(?:IconPack|Iconpack|Signal)$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
  return `com.oneufy.${style}.${item.category === 'icons' ? 'iconpack' : item.category}`;
}

export async function getVectorStatus(): Promise<VectorStatus> {
  if (!isKsuEnvironment()) return { cliPath: null, framework: 'Preview', modules: [] };
  const res = await execCommand(`${MOD_DIR_SCRIPT}
CLI=""
[ -x /data/adb/lspd/cli ] && CLI=/data/adb/lspd/cli
[ -z "$CLI" ] && [ -x /data/adb/lspd/bin/cli ] && CLI=/data/adb/lspd/bin/cli
[ -n "$CLI" ] && echo "CLI=$CLI"
[ -n "$CLI" ] && "$CLI" modules ls 2>/dev/null`);
  const cliMatch = res.stdout.match(/^CLI=(.+)$/m);
  const modules = res.stdout.split('\n').map((line) => line.trim()).filter((line) => /^com\.oneufy\./i.test(line));
  return { cliPath: cliMatch?.[1] || null, framework: cliMatch ? 'Vector / LSPosed' : 'LSPosed CLI unavailable', modules };
}

export async function reapplyActiveStyles(currentStates: Record<OverlayCategory, SectionState>, loadedItems: Record<OverlayCategory, OverlayItem[]>): Promise<number> {
  let applied = 0;
  for (const category of Object.keys(currentStates) as OverlayCategory[]) {
    const state = currentStates[category];
    const item = state.enabled && state.selectedId ? loadedItems[category].find((candidate) => candidate.id === state.selectedId) : null;
    if (item) { await installAndActivateItem(item); applied += 1; }
  }
  if (applied) await restartSystemUi();
  return applied;
}

export async function enableSafeMode(): Promise<void> {
  if (!isKsuEnvironment()) return;
  const script = `${MOD_DIR_SCRIPT}
CLI=""
[ -x /data/adb/lspd/cli ] && CLI=/data/adb/lspd/cli
[ -z "$CLI" ] && [ -x /data/adb/lspd/bin/cli ] && CLI=/data/adb/lspd/bin/cli
if [ -n "$CLI" ]; then
  "$CLI" modules ls 2>/dev/null | grep -E '^com\\.oneufy\\.' | while read -r PKG; do "$CLI" modules disable "$PKG" >/dev/null 2>&1 || true; done
fi
for DIR in IconPack Wifi Signal; do rm -f "$MODDIR/assets/$DIR/.on"; done`;
  await execCommand(script);
  await restartSystemUi();
}

export async function openVectorManager(): Promise<void> {
  if (!isKsuEnvironment()) return;
  await execCommand('(monkey -p org.lsposed.manager 1 >/dev/null 2>&1 || monkey -p io.github.jingmatrix.vector 1 >/dev/null 2>&1 || true)');
}

export async function checkItemScope(item: OverlayItem): Promise<boolean> {
  if (!isKsuEnvironment()) return false;
  const pkg = packageNameForItem(item);
  const res = await execCommand(`${MOD_DIR_SCRIPT}
CLI=""
[ -x /data/adb/lspd/cli ] && CLI=/data/adb/lspd/cli
[ -z "$CLI" ] && [ -x /data/adb/lspd/bin/cli ] && CLI=/data/adb/lspd/bin/cli
[ -n "$CLI" ] && "$CLI" scope ls "${pkg}" 2>/dev/null`);
  return /com\.android\.systemui\/(?:0|-1)/.test(res.stdout);
}
