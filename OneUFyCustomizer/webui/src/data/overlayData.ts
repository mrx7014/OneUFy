import { OverlayCategory, OverlayItem, SectionConfig } from '../types';

// The module now ships installable LSPosed APKs instead of overlay APKs.
// Keep this order: IconPack -> Wifi -> Signal.
export const SECTION_CONFIGS: SectionConfig[] = [
  {
    category: 'icons',
    title: 'Icon Packs',
    subtitle: 'Install an LSPosed icon pack for the complete status bar',
    folderName: 'IconPack',
    icon: 'Sparkles',
    defaultItemId: '',
  },
  {
    category: 'wifi',
    title: 'Wi-Fi Icons',
    subtitle: 'Install an LSPosed Wi-Fi icon style',
    folderName: 'Wifi',
    icon: 'Wifi',
    defaultItemId: '',
  },
  {
    category: 'signal',
    title: 'Signal Icons',
    subtitle: 'Install an LSPosed cellular signal icon style',
    folderName: 'Signal',
    icon: 'Signal',
    defaultItemId: '',
  },
];

export const ALL_OVERLAYS: Record<OverlayCategory, OverlayItem[]> = {
  icons: [],
  wifi: [],
  signal: [],
};

export function getItemsForOneUiVersion(_isOneUi7Plus: boolean): Record<OverlayCategory, OverlayItem[]> {
  return {
    icons: [],
    wifi: [],
    signal: [],
  };
}
