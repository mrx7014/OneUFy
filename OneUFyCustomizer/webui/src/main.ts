import {
  getDeviceInfo,
  loadCategoryItems,
  getSectionsState,
  toggleSection,
  selectOverlayItem,
  restartSystemUi,
  uninstallAllStyles,
  getVectorStatus,
  reapplyActiveStyles,
} from './services/overlayManager';
import type { ActivationStatus } from './services/overlayManager';
import { initWindowInsets } from './services/ksuBridge';
import { getApkIconDataUrl } from './services/apkIcon';
import { loadThemeSettings, saveThemeSettings } from './services/themeManager';
import { SECTION_CONFIGS } from './data/overlayData';
import type { DeviceInfo, OverlayCategory, OverlayItem, SectionState } from './types';
import './styles/index.css';

const emptyStates = (): Record<OverlayCategory, SectionState> => ({
  icons: { category: 'icons', enabled: false, selectedId: null, selectedName: null, selectedFilename: null, itemCount: 0 },
  wifi: { category: 'wifi', enabled: false, selectedId: null, selectedName: null, selectedFilename: null, itemCount: 0 },
  signal: { category: 'signal', enabled: false, selectedId: null, selectedName: null, selectedFilename: null, itemCount: 0 },
});

const labels: Record<OverlayCategory, string> = { icons: 'Icon Pack', wifi: 'Wi-Fi', signal: 'Signal' };
const glyphs: Record<OverlayCategory, string> = {
  icons: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg>',
  wifi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 8.7a13.4 13.4 0 0 1 16.8 0M6.9 12.3a8.1 8.1 0 0 1 10.2 0M10.3 15.9a3 3 0 0 1 3.4 0"/><circle cx="12" cy="19" r="1.25" fill="currentColor" stroke="none"/></svg>',
  signal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="16" width="3" height="5" rx="1"/><rect x="8" y="13" width="3" height="8" rx="1"/><rect x="13" y="9" width="3" height="12" rx="1"/><rect x="18" y="4" width="3" height="17" rx="1"/></svg>',
};
const uiIcons: Record<string, string> = {
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7.5h14M9.5 7.5V4.5h5v3M7.5 7.5l.8 12h7.4l.8-12M10.5 11v5.5M13.5 11v5.5"/></svg>',
  systemui: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.4 8.3A7.5 7.5 0 1 0 19 14"/><path d="M18.4 4.5v3.8h-3.8"/><circle cx="12" cy="12" r="2.2"/></svg>',
  sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.6"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4m0-13.4-1.4 1.4M6.7 17.3l-1.4 1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 15.7A8 8 0 0 1 8.3 4.5 8.2 8.2 0 1 0 19.5 15.7Z"/><path d="M16.5 4.5v2M15.5 5.5h2"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 13.7 9l5.8 1.7-5.8 1.7L12 18.2l-1.7-5.8-5.8-1.7L10.3 9 12 3.2Z"/><path d="m18.5 16 .6 2 .9.5-.9.5-.6 2-.6-2-.9-.5.9-.5.6-2Z"/></svg>',
  warning: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 16H3L12 3Z"/><path d="M12 9v4m0 3h.01"/></svg>',
  palette: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18h1.3a1.7 1.7 0 0 0 1.1-3c-.9-.8-.3-2.3.9-2.3H17a4 4 0 0 0 4-4A8.7 8.7 0 0 0 12 3Z"/><circle cx="7.8" cy="11" r=".9" fill="currentColor" stroke="none"/><circle cx="10" cy="7.3" r=".9" fill="currentColor" stroke="none"/><circle cx="14.2" cy="7.3" r=".9" fill="currentColor" stroke="none"/></svg>',
};
const COLOR_OPTIONS = [
  { id: 'blue', name: 'Blue', value: '#8eb8ff', strong: '#5287df' },
  { id: 'purple', name: 'Purple', value: '#b79aff', strong: '#8667dc' },
  { id: 'green', name: 'Green', value: '#7ed6ae', strong: '#3aab78' },
  { id: 'orange', name: 'Orange', value: '#ffb86b', strong: '#df7e2e' },
  { id: 'red', name: 'Red', value: '#ff8f9c', strong: '#d95668' },
  { id: 'cyan', name: 'Cyan', value: '#72dbe6', strong: '#2daab8' },
] as const;

const root = document.getElementById('root')!;
let device: DeviceInfo | null = null;
let items: Record<OverlayCategory, OverlayItem[]> = { icons: [], wifi: [], signal: [] };
let states = emptyStates();
let busy = true;
const storedTheme = loadThemeSettings();
let themeSettings = { ...storedTheme, mode: storedTheme.mode === 'light' ? 'light' as const : 'dark' as const };
let dark = themeSettings.mode === 'dark';
let manualColorId = localStorage.getItem('oneufy_manual_color') || 'blue';
let dynamicColor = localStorage.getItem('oneufy_dynamic_color') !== 'off';
let manualColor = COLOR_OPTIONS.find((color) => color.id === manualColorId) || COLOR_OPTIONS[0];
let open: Record<OverlayCategory, boolean> = { icons: true, wifi: false, signal: false };
let notice: { title: string; message: string; kind: string } | null = null;
let noticeTimer = 0;
let pendingItem: OverlayItem | null = null;
let vectorStatus: { cliPath: string | null; framework: string; modules: string[] } = { cliPath: null, framework: 'Checking framework…', modules: [] };
let restarting = false;
const iconLoads = new Map<string, Promise<string | null>>();

function syncTheme() { dark = themeSettings.mode === 'dark'; document.documentElement.dataset.theme = dark ? 'dark' : 'light'; }
function applyDynamicTheme() {
  const style = document.documentElement.style;
  const color = dynamicColor ? manualColor : COLOR_OPTIONS[0];
  style.setProperty('--primary', color.value);
  style.setProperty('--primary-strong', color.strong);
  style.setProperty('--primary-bg', `${color.value}2b`);
  style.setProperty('--dynamic-accent', color.value);
}
function escapeHtml(value: unknown): string { return String(value ?? '').replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char] || char)); }
function activationMessage(status: ActivationStatus): string {
  if (status === 'activated') return 'LSPosed enabled with com.android.systemui scope.';
  if (status === 'cli-missing') return 'LSPosed CLI was not found. Enable the app and scope manually in LSPosed Manager.';
  if (status === 'cli-disabled') return 'Enable Vector CLI once in Manager Settings, then select this app again.';
  return 'The package could not be identified. Enable it and set SystemUI scope manually in LSPosed Manager.';
}
function showNotice(title: string, message: string, kind = 'info') { notice = { title, message, kind }; window.clearTimeout(noticeTimer); noticeTimer = window.setTimeout(() => { notice = null; render(); }, 5200); render(); }
function requestSelect(item: OverlayItem) {
  const current = states[item.category];
  if (current.enabled && current.selectedId === item.id) return showNotice('Already active', `${item.name} is already applied to SystemUI.`);
  if (Object.values(states).some((state) => state.enabled)) { pendingItem = item; render(); return; }
  void selectItem(item);
}
async function confirmSwitch() {
  const item = pendingItem; pendingItem = null; if (!item) return;
  busy = true; render();
  try { await uninstallAllStyles(); states = emptyStates(); await selectItem(item); }
  catch (error) { busy = false; showNotice('Switch failed', error instanceof Error ? error.message.slice(0, 220) : 'Could not clear the previous style.', 'error'); }
}
function renderSection(category: OverlayCategory, folderName: string): string {
  const state = states[category]; const list = items[category] || []; const expanded = open[category];
  if (category === 'wifi' && !list.length) return `<section class="style-section coming-soon"><button class="section-head" data-action="expand" data-category="${category}"><span class="section-glyph">${glyphs[category]}</span><span class="section-copy"><b>Wi-Fi</b><small>Coming soon</small></span><span class="chevron">·</span></button></section>`;
  const cards = list.length ? list.map((item) => `<button class="app-card ${state.selectedId === item.id ? 'selected' : ''}" data-action="select" data-id="${escapeHtml(item.id)}" data-category="${category}" ${busy ? 'disabled' : ''}><span class="app-glyph icon-slot" data-icon-key="${escapeHtml(`${category}:${item.id}`)}">${glyphs[category]}</span><span class="app-name">${escapeHtml(item.name)}</span><small>${escapeHtml(item.filename)}</small>${state.selectedId === item.id ? '<i>✓</i>' : ''}</button>`).join('') : `<p class="empty">No APKs found in <code>/assets/${escapeHtml(folderName)}</code>.</p>`;
  return `<section class="style-section ${state.enabled ? 'active' : ''}"><button class="section-head" data-action="expand" data-category="${category}"><span class="section-glyph">${glyphs[category]}</span><span class="section-copy"><b>${labels[category]}</b><small>${escapeHtml(state.enabled ? state.selectedName : `${list.length} available apps`)}</small></span><span class="state-pill ${state.enabled ? 'on' : ''}">${state.enabled ? 'ACTIVE' : list.length ? 'READY' : 'SOON'}</span><span class="chevron">${expanded ? '−' : '+'}</span></button>${expanded ? `<div class="section-body"><div class="app-grid">${cards}</div><label class="switch-row"><span>Enable ${labels[category]}</span><input type="checkbox" data-action="toggle" data-category="${category}" ${state.enabled ? 'checked' : ''} ${busy || !list.length ? 'disabled' : ''}/><span class="switch"></span></label></div>` : ''}</section>`;
}
function render() {
  syncTheme(); applyDynamicTheme();
  const activeCount = SECTION_CONFIGS.filter((section) => states[section.category]?.enabled).length;
  const sections = SECTION_CONFIGS.map((config) => renderSection(config.category, config.folderName)).join('');
  const noticeHtml = notice ? `<div class="notice ${escapeHtml(notice.kind)}"><b>${escapeHtml(notice.title)}</b><span>${escapeHtml(notice.message)}</span></div>` : '';
  const modalHtml = pendingItem ? `<div class="modal-backdrop"><section class="confirm-modal" role="dialog" aria-modal="true"><div class="modal-icon">${uiIcons.warning}</div><h2>Replace current style?</h2><p><b>${escapeHtml(pendingItem.name)}</b> will replace the currently active OneUFy style. Clear the old app first to prevent LSPosed conflicts.</p><div class="modal-actions"><button data-action="cancel-switch">Cancel</button><button class="primary" data-action="confirm-switch">Clear & Install</button></div></section></div>` : '';
  root.innerHTML = `<main class="app-shell"><header class="topbar"><div class="brand"><div class="brand-mark">${uiIcons.sparkle}</div><div><strong>One<span>UFy</span></strong><small>Status Bar Studio</small></div></div><div class="actions"><button class="round danger" data-action="cleanup" ${busy ? 'disabled' : ''} aria-label="Uninstall all OneUFy LSPosed apps" title="Uninstall all OneUFy LSPosed apps">${uiIcons.trash}</button><button class="round systemui" data-action="systemui" ${busy ? 'disabled' : ''} aria-label="Restart SystemUI" title="Restart SystemUI">${restarting ? '<span class="mini-spinner"></span>' : uiIcons.systemui}</button><button class="round" data-action="toggle-theme" aria-label="Toggle dark mode" title="Toggle dark mode">${dark ? uiIcons.sun : uiIcons.moon}</button></div></header><section class="status-card ${busy ? 'loading' : ''}"><div class="status-heading"><span class="status-dot"></span><div><span class="status-kicker">CONTROL CENTER</span><h1>${busy ? 'Preparing your workspace' : 'OneUI Customizer Ready'}</h1><p>${busy ? 'Reading assets or applying changes' : `${activeCount} of ${SECTION_CONFIGS.length} styles active`}</p></div><span class="status-badge">${busy ? 'BUSY' : 'ONLINE'}</span></div>${device ? `<div class="device-line"><span>${escapeHtml(device.model)}</span><span>${escapeHtml(device.oneUiVersion)}</span><span>${escapeHtml(device.androidVersion)}</span><span>${escapeHtml(device.rootBackend)}</span></div>` : ''}<div class="framework-line"><span>${escapeHtml(vectorStatus.framework)}</span><span class="${vectorStatus.cliPath ? 'ready' : 'safe'}">${vectorStatus.cliPath ? 'VECTOR READY' : 'MANUAL MODE'}</span></div><div class="color-panel"><div class="color-panel-head"><span class="dynamic-icon">${uiIcons.palette}</span><span class="dynamic-copy"><b>Dynamic Color</b><small>Choose your interface color manually</small></span><span class="color-name">${escapeHtml(manualColor.name)}</span></div><div class="color-swatches">${COLOR_OPTIONS.map((color) => `<button class="color-swatch ${manualColor.id === color.id ? 'selected' : ''}" data-action="color" data-color="${color.id}" aria-label="${color.name}" title="${color.name}" style="--swatch:${color.value};--swatch-strong:${color.strong}"><i></i>${manualColor.id === color.id ? '<b>✓</b>' : ''}</button>`).join('')}</div><button class="dynamic-row ${dynamicColor ? 'enabled' : ''}" data-action="dynamic" ${busy ? 'disabled' : ''}><span class="dynamic-copy"><b>Use Dynamic Color</b><small>Apply the selected color across OneUFy</small></span><span class="dynamic-switch"><i></i></span></button></div></section><div class="sections">${sections}</div><footer><span>OneUFy ${escapeHtml(device?.moduleVersion || 'v1.0.0')}</span></footer>${noticeHtml}${modalHtml}</main>`;
  hydrateVisibleIcons();
}
function hydrateVisibleIcons() {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>('[data-icon-key]'));
  const hydrate = (node: HTMLElement) => { const key = node.dataset.iconKey || ''; const separator = key.indexOf(':'); const category = key.slice(0, separator) as OverlayCategory; const id = key.slice(separator + 1); const item = items[category]?.find((candidate) => candidate.id === id); if (!item) return; let promise = iconLoads.get(key); if (!promise) { promise = getApkIconDataUrl(item); iconLoads.set(key, promise); } void promise.then((dataUrl) => { const current = root.querySelector<HTMLElement>(`[data-icon-key="${CSS.escape(key)}"]`); if (current && dataUrl && !current.querySelector('img')) current.innerHTML = `<img src="${dataUrl}" alt="" loading="lazy"/>`; }); };
  if ('IntersectionObserver' in window) { const observer = new IntersectionObserver((entries) => entries.forEach((entry) => { if (entry.isIntersecting) { hydrate(entry.target as HTMLElement); observer.unobserve(entry.target); } }), { root: null, rootMargin: '120px' }); nodes.forEach((node) => observer.observe(node)); } else nodes.slice(0, 10).forEach(hydrate);
}
async function refresh() { busy = true; render();   try { [device, items] = await Promise.all([getDeviceInfo(), loadCategoryItems(true)]); states = await getSectionsState(items); vectorStatus = await getVectorStatus(); } catch (error) { console.error('[OneUFy] Initialization failed', error); showNotice('Load failed', 'Could not read OneUFy assets or device state.', 'error'); } finally { busy = false; render(); } }
async function selectItem(item: OverlayItem) { busy = true; render(); try { const result = await selectOverlayItem(item, states, items); states = result.updatedStates; const ok = result.activationStatus === 'activated'; showNotice(ok ? 'Activated' : 'Installed', `Installed ${item.name}. ${activationMessage(result.activationStatus)}`, ok ? 'success' : 'warning'); } catch (error) { const message = error instanceof Error ? error.message : 'The selected APK could not be installed.'; showNotice('Installation failed', message.replace(/^APK_INSTALL_ERROR\s*/i, '').slice(0, 220), 'error'); } finally { busy = false; render(); } }
async function toggleItem(category: OverlayCategory, enabled: boolean) { busy = true; render(); try { const result = await toggleSection(category, enabled, states, items); states = result.updatedStates; if (enabled) { const ok = result.activationStatus === 'activated'; showNotice(ok ? 'Activated' : 'Installed', activationMessage(result.activationStatus), ok ? 'success' : 'warning'); } else showNotice('Disabled', `${labels[category]} style disabled.`); } catch (error) { showNotice('Action failed', error instanceof Error ? error.message : 'Could not update this LSPosed style.', 'error'); } finally { busy = false; render(); } }
async function restartUi() { restarting = true; busy = true; render(); try { await restartSystemUi(); showNotice('SystemUI restarted', 'Your active style should now be applied.', 'success'); } catch (error) { showNotice('Restart failed', error instanceof Error ? error.message : 'Could not restart SystemUI.', 'error'); } finally { restarting = false; busy = false; render(); } }
async function reapply() { busy = true; render(); try { const count = await reapplyActiveStyles(states, items); showNotice('Styles reapplied', `${count} active style${count === 1 ? '' : 's'} sent to Vector and SystemUI restarted.`, 'success'); } catch (error) { showNotice('Reapply failed', error instanceof Error ? error.message : 'Could not reapply active styles.', 'error'); } finally { busy = false; render(); } }
async function cleanup() { if (!window.confirm('Uninstall every OneUFy LSPosed style app and clear all saved selections?')) return; busy = true; render(); try { const result = await uninstallAllStyles(); states = emptyStates(); showNotice('Cleanup complete', `${result.removed} app${result.removed === 1 ? '' : 's'} removed${result.failed ? `; ${result.failed} failed` : ''}.`, result.failed ? 'warning' : 'success'); } catch { showNotice('Cleanup failed', 'Could not finish uninstalling the style apps.', 'error'); } finally { busy = false; render(); } }
root.addEventListener('click', (event) => { const element = (event.target as HTMLElement).closest<HTMLElement>('[data-action]'); if (!element) return; const action = element.dataset.action; if (action === 'expand') { const category = element.dataset.category as OverlayCategory; open[category] = !open[category]; render(); } else if (action === 'toggle-theme') { themeSettings.mode = themeSettings.mode === 'dark' ? 'light' : 'dark'; saveThemeSettings(themeSettings); render(); showNotice('Theme updated', themeSettings.mode === 'dark' ? 'Dark mode enabled.' : 'Light mode enabled.', 'success'); } else if (action === 'dynamic' && !busy) { dynamicColor = !dynamicColor; localStorage.setItem('oneufy_dynamic_color', dynamicColor ? 'on' : 'off'); render(); } else if (action === 'color' && !busy) { const chosen = COLOR_OPTIONS.find((color) => color.id === element.dataset.color); if (chosen) { manualColor = chosen; localStorage.setItem('oneufy_manual_color', chosen.id); dynamicColor = true; localStorage.setItem('oneufy_dynamic_color', 'on'); render(); } } else if (action === 'systemui' && !busy) void restartUi(); else if (action === 'reapply' && !busy) void reapply(); else if (action === 'cleanup' && !busy) void cleanup(); else if (action === 'cancel-switch') { pendingItem = null; render(); } else if (action === 'confirm-switch' && !busy) void confirmSwitch(); else if (action === 'select' && !busy) { const category = element.dataset.category as OverlayCategory; const item = items[category].find((candidate) => candidate.id === element.dataset.id); if (item) requestSelect(item); } });
root.addEventListener('change', (event) => { const element = event.target as HTMLInputElement; if (element.dataset.action === 'toggle' && !busy) void toggleItem(element.dataset.category as OverlayCategory, element.checked); });
initWindowInsets(); syncTheme(); render(); void refresh();
