export interface StripTemplate {
  id: string;
  name: string;
  edition: string;
  description: string;
  paperBg: string;
  frameBorder: string;
  inkColor: string;
  mutedInkColor: string;
  accentColor: string;
  layout: 'vertical-4' | 'grid-2x2';
  aspectNote: string;
}

export interface RitualStep {
  number: string;
  title: string;
  subtitle: string;
  description: string;
  detail: string;
}
