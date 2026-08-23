import React, { useState, useEffect } from 'react';
import {
  OverlayCategory,
  SectionState,
  ModuleStatus,
  ThemeMode,
  DeviceInfo,
  OverlayItem,
  ToastMessage,
} from './types';
import { SECTION_CONFIGS, getItemsForOneUiVersion } from './data/overlayData';
import {
  getDeviceInfo,
  loadCategoryItems,
  getSectionsState,
  toggleSection,
  selectOverlayItem,
  rebootDevice,
  uninstallAllStyles,
} from './services/overlayManager';
import { initWindowInsets, isKsuEnvironment } from './services/ksuBridge';
import { HeaderCard } from './components/HeaderCard';
import { SectionCard } from './components/SectionCard';
import { ThemeToggle } from './components/ThemeToggle';
import { CompatibilityBanner } from './components/CompatibilityBanner';
import { StatusToast } from './components/StatusToast';
import { BrandLogo } from './components/BrandLogo';
import { Power, Trash2 } from 'lucide-react';

export const App: React.FC = () => {
  const [status, setStatus] = useState<ModuleStatus>('idle');
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Default to One UI 7+ dataset initially
  const initialData = getItemsForOneUiVersion(true);
  const [categoryItems, setCategoryItems] = useState<Record<OverlayCategory, OverlayItem[]>>(initialData);
  const [sectionsState, setSectionsState] = useState<Record<OverlayCategory, SectionState>>({
    wifi: {
      category: 'wifi',
      enabled: false,
      selectedId: initialData.wifi[0]?.id || 'wifi5',
      selectedName: initialData.wifi[0]?.name || 'WIFI 5 OneUI 7+',
      selectedFilename: initialData.wifi[0]?.filename || 'wifi5.apk',
      itemCount: initialData.wifi.length,
    },
    signal: {
      category: 'signal',
      enabled: false,
      selectedId: initialData.signal[0]?.id || 'signal8-5-5',
      selectedName: initialData.signal[0]?.name || 'Signal 8.5 5 OneUI 7+',
      selectedFilename: initialData.signal[0]?.filename || 'signal8.5-5.apk',
      itemCount: initialData.signal.length,
    },
    icons: {
      category: 'icons',
      enabled: false,
      selectedId: null,
      selectedName: null,
      selectedFilename: null,
      itemCount: 0,
    },
  });

  // Helper to add toast messages
  const addToast = (
    title: string,
    message: string,
    type: ToastMessage['type'] = 'info',
    actionLabel?: string,
    onAction?: () => void
  ) => {
    const newToast: ToastMessage = {
      id: Math.random().toString(36).substring(2, 9),
      title,
      message,
      type,
      timestamp: Date.now(),
      actionLabel,
      onAction,
    };
    setToasts((prev) => [...prev, newToast]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
    }, actionLabel ? 6500 : 3800);
  };

  // Initialize theme, insets, and dynamic LSPosed APK scan on mount
  useEffect(() => {
    initWindowInsets();

    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme: ThemeMode = prefersDark ? 'dark' : 'light';
    setTheme(initialTheme);
    document.documentElement.setAttribute('data-theme', initialTheme);

    const initializeData = async () => {
      try {
        setStatus('working');
        const devInfo = await getDeviceInfo();
        setDeviceInfo(devInfo);

        // Determine if device is One UI 7.0+
        const isOneUi7Plus =
          !devInfo.isSamsung ||
          devInfo.oneUiNumeric === undefined ||
          devInfo.oneUiNumeric >= 7.0;

        const scannedItems = await loadCategoryItems(isOneUi7Plus);
        setCategoryItems(scannedItems);

        const states = await getSectionsState(scannedItems);
        setSectionsState(states);
        setStatus('ready');
      } catch (e) {
        console.error('Initialization error:', e);
        setStatus('idle');
      }
    };

    initializeData();
  }, []);

  const handleThemeChange = (newTheme: ThemeMode) => {
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  // Device Reboot Handler
  const handleReboot = async () => {
    addToast('Rebooting...', 'Initiating device reboot sequence', 'info');
    await rebootDevice();
  };

  const handleUninstallAll = async () => {
    const confirmed = window.confirm(
      'This will uninstall every OneUFy LSPosed style app found in the module assets and clear all saved selections. Continue?'
    );
    if (!confirmed) return;

    try {
      setStatus('working');
      const result = await uninstallAllStyles();
      setSectionsState((prev) => ({
        wifi: { ...prev.wifi, enabled: false, selectedId: null, selectedName: null, selectedFilename: null },
        signal: { ...prev.signal, enabled: false, selectedId: null, selectedName: null, selectedFilename: null },
        icons: { ...prev.icons, enabled: false, selectedId: null, selectedName: null, selectedFilename: null },
      }));
      setStatus('ready');
      addToast(
        'Cleanup Complete',
        `Removed ${result.removed} LSPosed app${result.removed === 1 ? '' : 's'}${result.failed ? `; ${result.failed} could not be removed` : ''}. SystemUI restarted.`,
        result.failed ? 'warning' : 'success'
      );
    } catch (err) {
      console.error('Cleanup error:', err);
      setStatus('error');
      addToast('Cleanup Failed', 'Could not uninstall all LSPosed style apps.', 'error');
    }
  };

  // Preview Mode One UI Version Switcher
  const handleTogglePreviewOneUiVersion = async () => {
    if (!deviceInfo) return;
    const isCurrently7Plus = deviceInfo.oneUiNumeric !== undefined && deviceInfo.oneUiNumeric >= 7.0;
    const targetIs7Plus = !isCurrently7Plus;
    const newVersion = targetIs7Plus ? 'One UI 7.0' : 'One UI 6.1';
    const newNumeric = targetIs7Plus ? 7.0 : 6.1;

    const updatedDevInfo: DeviceInfo = {
      ...deviceInfo,
      oneUiVersion: newVersion,
      oneUiNumeric: newNumeric,
    };
    setDeviceInfo(updatedDevInfo);

    const scannedItems = await loadCategoryItems(targetIs7Plus);
    setCategoryItems(scannedItems);

    const states = await getSectionsState(scannedItems);
    setSectionsState(states);

    addToast(
      'Preview Version Switched',
      `Switched preview environment to ${newVersion}`,
      'info'
    );
  };

  // Master section handler: installs or disables the selected LSPosed APK
  const handleToggleSection = async (category: OverlayCategory, enabled: boolean) => {
    try {
      setStatus('working');
      const res = await toggleSection(category, enabled, sectionsState, categoryItems);
      setSectionsState(res.updatedStates);
      setStatus('ready');

      const selectedName = res.updatedStates[category].selectedName || 'Overlay';
      if (enabled) {
        const activationNote = res.activationStatus === 'activated'
          ? 'LSPosed was enabled with com.android.systemui scope.'
          : res.activationStatus === 'cli-missing'
          ? 'LSPosed CLI is unavailable; enable it manually in LSPosed Manager Settings.'
          : res.activationStatus === 'cli-disabled'
          ? 'LSPosed CLI is not enabled; enable CLI once in LSPosed Manager Settings.'
          : 'The installed package could not be identified; enable it manually in LSPosed Manager.';
        addToast(
          res.activationStatus === 'activated' ? 'LSPosed Activated' : 'App Installed - Manual Step Needed',
          `Installed '${selectedName}'. ${activationNote}`,
          res.activationStatus === 'activated' ? 'success' : 'warning',
          'Restart SystemUI',
          handleReboot
        );
      } else {
        addToast(
          'LSPosed App Disabled',
          `Disabled '${selectedName}'. Restart SystemUI to restore the default.`,
          'info',
          'Reboot Now',
          handleReboot
        );
      }
    } catch (err) {
      console.error('Toggle error:', err);
      setStatus('error');
      addToast('Error', 'Failed to install or update the LSPosed app', 'error');
    }
  };

  // Item Selection Handler
  const handleSelectItem = async (item: OverlayItem) => {
    try {
      setStatus('working');
      const res = await selectOverlayItem(item, sectionsState, categoryItems);
      setSectionsState(res.updatedStates);
      setStatus('ready');

      const activationNote = res.activationStatus === 'activated'
        ? 'LSPosed was enabled with com.android.systemui scope.'
        : res.activationStatus === 'cli-missing'
        ? 'LSPosed CLI is unavailable; enable it manually in LSPosed Manager Settings.'
        : res.activationStatus === 'cli-disabled'
        ? 'LSPosed CLI is not enabled; enable CLI once in LSPosed Manager Settings.'
        : 'The installed package could not be identified; enable it manually in LSPosed Manager.';
      addToast(
        res.activationStatus === 'activated' ? 'LSPosed Activated' : 'App Installed - Manual Step Needed',
        `Installed '${item.name}' and restarted SystemUI. ${activationNote}`,
        res.activationStatus === 'activated' ? 'success' : 'warning',
        'Reboot Now',
        handleReboot
      );
    } catch (err) {
      console.error('Item selection error:', err);
      setStatus('error');
      addToast('Error', 'Failed to install the selected LSPosed app', 'error');
    }
  };

  // SECTION_CONFIGS is already ordered: Icon Pack -> Wi-Fi -> Signal
  const isOneUi7Plus =
    !deviceInfo ||
    !deviceInfo.isSamsung ||
    deviceInfo.oneUiNumeric === undefined ||
    deviceInfo.oneUiNumeric >= 7.0;

  const visibleConfigs = SECTION_CONFIGS;

  const availableCategories = visibleConfigs.map((c) => c.category);

  return (
    <div className="app-container">
      {/* Top Application Bar */}
      <header className="top-app-bar">
        <div className="brand-section">
          <BrandLogo size={38} />
          <div className="brand-title-group">
            <div className="brand-title-row">
              <h1 className="brand-title">
                <span>One</span>
                <span className="brand-highlight">UFy</span>
              </h1>
              <span className="brand-version-chip">{deviceInfo?.moduleVersion || 'v1.0.0'}</span>
            </div>
            <span className="brand-subtitle">OneUI Status Customizer</span>
          </div>
        </div>

        <div className="top-bar-actions">
          <button
            className="icon-button cleanup-btn"
            onClick={handleUninstallAll}
            title="Uninstall all OneUFy LSPosed apps"
            disabled={status === 'working'}
            aria-label="Uninstall all OneUFy LSPosed apps"
          >
            <Trash2 size={18} />
          </button>
          <button
            className="icon-button reboot-btn"
            onClick={handleReboot}
            title="Reboot Device"
            disabled={status === 'working'}
            aria-label="Reboot Device"
          >
            <Power size={18} />
          </button>
          <ThemeToggle currentTheme={theme} onThemeChange={handleThemeChange} />
        </div>
      </header>

      {/* Header Status Card */}
      <HeaderCard
        status={status}
        deviceInfo={deviceInfo}
        sectionsState={sectionsState}
        availableCategories={availableCategories}
        onToggleVersion={!isKsuEnvironment() ? handleTogglePreviewOneUiVersion : undefined}
      />

      {/* Dismissable One UI 7+ Compatibility Notice */}
      {isOneUi7Plus && (
        <CompatibilityBanner oneUiVersion={deviceInfo?.oneUiVersion || 'One UI 7.0'} />
      )}

      {/* Categorized Sections: Icon Pack, Wi-Fi, Signal */}
      {visibleConfigs.map((config) => (
        <SectionCard
          key={config.category}
          config={config}
          items={categoryItems[config.category]}
          state={sectionsState[config.category]}
          onToggle={handleToggleSection}
          onSelectItem={handleSelectItem}
          disabled={status === 'working'}
        />
      ))}

      {/* Toast Notification Shelf */}
      <StatusToast
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
};
