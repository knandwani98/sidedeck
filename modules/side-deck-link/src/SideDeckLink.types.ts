export type DeckIcon = {
  kind: string;
  ref: string;
};

export type DeckButtonAppearance = {
  label?: string;
  icon: DeckIcon;
  color: string;
  opacity?: number;
};

export type DeckButton = {
  id: string;
  slot: number;
  label: string;
  color: string;
  icon?: DeckIcon;
  opacity?: number;
  onAppearance?: DeckButtonAppearance;
  activeWhen?: 'mute' | 'toggle' | string;
};

export type WelcomeInfo = {
  macName: string;
  volume: boolean;
  brightness: boolean;
  buttons: DeckButton[];
};

export type MacState = {
  volume: number;
  mute: boolean;
  brightness: number;
  runningButtons?: string[];
  activeButtons?: string[];
};

export type ControlKind = 'volume' | 'brightness';

export type SideDeckLinkModuleEvents = {
  onState: (state: MacState) => void;
  onDeck: (deck: { buttons: DeckButton[] }) => void;
};
