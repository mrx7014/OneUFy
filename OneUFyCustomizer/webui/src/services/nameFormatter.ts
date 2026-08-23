const WORDS: Record<string, string> = {
  ios: 'iOS',
  emui: 'EMUI',
  dnd: 'DND',
  oxygenosold: 'OxygenOS Old',
  inline: 'InLine',
  inline2: 'InLine 2',
};

export function formatApkDisplayName(filename: string): string {
  const base = filename.replace(/\.apk$/i, '').replace(/-(?:wifi|signal|pack|iconpack)$/i, '').replace(/[_\-]+/g, ' ').trim();
  const compact = base.toLowerCase().replace(/\s+/g, '');
  if (WORDS[compact]) return WORDS[compact];
  return base.split(' ').map((word) => WORDS[word.toLowerCase()] || word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}
