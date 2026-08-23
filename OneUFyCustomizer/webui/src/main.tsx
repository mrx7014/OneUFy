import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  getDeviceInfo,
  loadCategoryItems,
  getSectionsState,
  toggleSection,
  selectOverlayItem,
  rebootDevice,
  uninstallAllStyles,
} from './services/overlayManager';
import type { ActivationStatus } from './services/overlayManager';
import { initWindowInsets, isKsuEnvironment } from './services/ksuBridge';
import { SECTION_CONFIGS } from './data/overlayData';
import type { DeviceInfo, OverlayCategory, OverlayItem, SectionState } from './types';
import './styles/index.css';

const EMPTY_STATES: Record<OverlayCategory, SectionState> = {
  icons: { category: 'icons', enabled: false, selectedId: null, selectedName: null, selectedFilename: null, itemCount: 0 },
  wifi: { category: 'wifi', enabled: false, selectedId: null, selectedName: null, selectedFilename: null, itemCount: 0 },
  signal: { category: 'signal', enabled: false, selectedId: null, selectedName: null, selectedFilename: null, itemCount: 0 },
};

const categoryLabel: Record<OverlayCategory, string> = { icons: 'Icon Pack', wifi: 'Wi-Fi', signal: 'Signal' };
const categoryGlyph: Record<OverlayCategory, string> = { icons: '✦', wifi: '⌁', signal: '▥' };
type Notice = { title: string; message: string; kind: 'success' | 'warning' | 'error' | 'info' };

function activationMessage(status: ActivationStatus): string {
  if (status === 'activated') return 'LSPosed enabled with com.android.systemui scope.';
  if (status === 'cli-missing') return 'LSPosed CLI was not found. Enable the app and scope manually in LSPosed Manager.';
  if (status === 'cli-disabled') return 'Enable LSPosed CLI once in Manager Settings, then select this app again.';
  return 'The package could not be identified. Enable it and set SystemUI scope manually in LSPosed Manager.';
}

function App() {
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [items, setItems] = useState<Record<OverlayCategory, OverlayItem[]>>({ icons: [], wifi: [], signal: [] });
  const [states, setStates] = useState<Record<OverlayCategory, SectionState>>(EMPTY_STATES);
  const [busy, setBusy] = useState(true);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [dark, setDark] = useState(true);
  const [open, setOpen] = useState<Record<OverlayCategory, boolean>>({ icons: true, wifi: false, signal: false });

  const show = (title: string, message: string, kind: Notice['kind'] = 'info') => {
    setNotice({ title, message, kind });
    window.setTimeout(() => setNotice(null), 5200);
  };

  const refresh = async () => {
    setBusy(true);
    try {
      const info = await getDeviceInfo();
      const scanned = await loadCategoryItems(true);
      const saved = await getSectionsState(scanned);
      setDevice(info); setItems(scanned); setStates(saved);
    } catch (error) {
      console.error('[OneUFy] Initialization failed', error);
      show('Load failed', 'Could not read OneUFy assets or device state.', 'error');
    } finally { setBusy(false); }
  };

  useEffect(() => {
    initWindowInsets();
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true;
    setDark(prefersDark);
    document.documentElement.dataset.theme = prefersDark ? 'dark' : 'light';
    void refresh();
  }, []);

  const activeCount = useMemo(() => SECTION_CONFIGS.filter((section) => states[section.category]?.enabled).length, [states]);

  const handleSelect = async (item: OverlayItem) => {
    setBusy(true);
    try {
      const result = await selectOverlayItem(item, states, items);
      setStates(result.updatedStates);
      const ok = result.activationStatus === 'activated';
      show(ok ? 'Activated' : 'Installed', `Installed ${item.name}. ${activationMessage(result.activationStatus)}`, ok ? 'success' : 'warning');
    } catch (error) {
      console.error('[OneUFy] Select failed', error);
      show('Installation failed', 'The selected APK could not be installed.', 'error');
    } finally { setBusy(false); }
  };

  const handleToggle = async (category: OverlayCategory, enabled: boolean) => {
    setBusy(true);
    try {
      const result = await toggleSection(category, enabled, states, items);
      setStates(result.updatedStates);
      if (enabled) {
        const ok = result.activationStatus === 'activated';
        show(ok ? 'Activated' : 'Installed', activationMessage(result.activationStatus), ok ? 'success' : 'warning');
      } else show('Disabled', `${categoryLabel[category]} style disabled.`, 'info');
    } catch (error) {
      console.error('[OneUFy] Toggle failed', error);
      show('Action failed', 'Could not update this LSPosed style.', 'error');
    } finally { setBusy(false); }
  };

  const handleCleanup = async () => {
    if (!window.confirm('Uninstall every OneUFy LSPosed style app and clear all saved selections?')) return;
    setBusy(true);
    try {
      const result = await uninstallAllStyles();
      setStates(EMPTY_STATES);
      show('Cleanup complete', `${result.removed} app${result.removed === 1 ? '' : 's'} removed${result.failed ? `; ${result.failed} failed` : ''}.`, result.failed ? 'warning' : 'success');
    } catch (error) {
      console.error('[OneUFy] Cleanup failed', error);
      show('Cleanup failed', 'Could not finish uninstalling the style apps.', 'error');
    } finally { setBusy(false); }
  };

  const toggleTheme = () => {
    const next = !dark; setDark(next); document.documentElement.dataset.theme = next ? 'dark' : 'light';
  };

  return <main className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark">O</div><div><strong>One<span>UFy</span></strong><small>Status Customizer</small></div></div>
      <div className="actions">
        <button className="round danger" onClick={() => void handleCleanup()} disabled={busy} title="Uninstall all OneUFy LSPosed apps">⌫</button>
        <button className="round" onClick={() => void rebootDevice()} disabled={busy} title="Reboot device">↻</button>
        <button className="round" onClick={toggleTheme} title="Toggle theme">{dark ? '☼' : '☾'}</button>
      </div>
    </header>

    <section className={`status-card ${busy ? 'loading' : ''}`}>
      <div><span className="status-dot" /><div><h1>{busy ? 'Working…' : 'OneUI Customizer Ready'}</h1><p>{busy ? 'Reading assets or applying changes' : `${activeCount} of ${SECTION_CONFIGS.length} styles active`}</p></div></div>
      {device && <div className="device-line"><span>{device.model}</span><span>{device.oneUiVersion}</span><span>{device.androidVersion}</span><span>{device.rootBackend}</span></div>}
    </section>

    <div className="intro"><div><h2>LSPosed styles</h2><p>Choose a style to install and apply it to SystemUI.</p></div><span className="order">Icon Pack · Wi-Fi · Signal</span></div>

    <div className="sections">{SECTION_CONFIGS.map((config) => {
      const category = config.category;
      const list = items[category] || [];
      const state = states[category];
      const expanded = open[category];
      return <section className={`style-section ${state?.enabled ? 'active' : ''}`} key={category}>
        <button className="section-head" onClick={() => setOpen((prev) => ({ ...prev, [category]: !prev[category] }))}>
          <span className="section-glyph">{categoryGlyph[category]}</span><span className="section-copy"><b>{categoryLabel[category]}</b><small>{state?.enabled ? state.selectedName : `${list.length} available apps`}</small></span><span className="chevron">{expanded ? '−' : '+'}</span>
        </button>
        {expanded && <div className="section-body">
          <div className="app-grid">{list.length ? list.map((item) => <button className={`app-card ${state?.selectedId === item.id ? 'selected' : ''}`} key={item.id} onClick={() => void handleSelect(item)} disabled={busy}>
            <span className="app-glyph">{categoryGlyph[category]}</span><span className="app-name">{item.name}</span><small>{item.filename}</small>{state?.selectedId === item.id && <i>✓</i>}
          </button>) : <p className="empty">No APKs found in `/assets/{config.folderName}`.</p>}</div>
          <label className="switch-row"><span>Enable {categoryLabel[category]}</span><input type="checkbox" checked={state?.enabled ?? false} disabled={busy || !list.length} onChange={(event) => void handleToggle(category, event.target.checked)} /><span className="switch" /></label>
        </div>}
      </section>;
    })}</div>

    <footer><span>OneUFy {device?.moduleVersion || 'v1.0.0'}</span><span>{isKsuEnvironment() ? 'Root connected' : 'Preview mode'}</span></footer>
    {notice && <div className={`notice ${notice.kind}`}><b>{notice.title}</b><span>{notice.message}</span></div>}
  </main>;
}

createRoot(document.getElementById('root')!).render(<App />);
