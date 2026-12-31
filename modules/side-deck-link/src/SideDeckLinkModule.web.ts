import { NativeModule, registerWebModule } from 'expo';

import { MuteState, SideDeckLinkModuleEvents, WelcomeInfo } from './SideDeckLink.types';

class SideDeckLinkModule extends NativeModule<SideDeckLinkModuleEvents> {
  async connect(_pairingJSON: string, _deviceId: string): Promise<WelcomeInfo> {
    throw new Error('SideDeckLink is available on iPhone and iPad.');
  }

  async mute(): Promise<MuteState> {
    throw new Error('SideDeckLink is available on iPhone and iPad.');
  }

  disconnect(): void {}
}

export default registerWebModule(SideDeckLinkModule, 'SideDeckLink');
