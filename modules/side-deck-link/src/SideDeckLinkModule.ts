import { NativeModule, requireNativeModule } from 'expo';

import { MuteState, SideDeckLinkModuleEvents, WelcomeInfo } from './SideDeckLink.types';

declare class SideDeckLinkModule extends NativeModule<SideDeckLinkModuleEvents> {
  connect(pairingJSON: string, deviceId: string): Promise<WelcomeInfo>;
  mute(): Promise<MuteState>;
  disconnect(): void;
}

export default requireNativeModule<SideDeckLinkModule>('SideDeckLink');
