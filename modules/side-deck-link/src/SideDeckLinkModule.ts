import { NativeModule, requireNativeModule } from 'expo';

import {
  ControlKind,
  MacState,
  SideDeckLinkModuleEvents,
  WelcomeInfo,
} from './SideDeckLink.types';

declare class SideDeckLinkModule extends NativeModule<SideDeckLinkModuleEvents> {
  connect(pairingJSON: string, deviceId: string): Promise<WelcomeInfo>;
  press(buttonId: string): Promise<MacState>;
  setValue(control: ControlKind, value: number): Promise<MacState>;
  mute(): Promise<MacState>;
  disconnect(): void;
}

export default requireNativeModule<SideDeckLinkModule>('SideDeckLink');
