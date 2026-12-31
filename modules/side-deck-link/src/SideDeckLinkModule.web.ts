import { NativeModule, registerWebModule } from 'expo';

import {
  ControlKind,
  MacState,
  SideDeckLinkModuleEvents,
  WelcomeInfo,
} from './SideDeckLink.types';

class SideDeckLinkModule extends NativeModule<SideDeckLinkModuleEvents> {
  async connect(_pairingJSON: string, _deviceId: string): Promise<WelcomeInfo> {
    throw new Error('SideDeckLink is available on iPhone and iPad.');
  }

  async press(_buttonId: string): Promise<MacState> {
    throw new Error('SideDeckLink is available on iPhone and iPad.');
  }

  async setValue(_control: ControlKind, _value: number): Promise<MacState> {
    throw new Error('SideDeckLink is available on iPhone and iPad.');
  }

  async mute(): Promise<MacState> {
    throw new Error('SideDeckLink is available on iPhone and iPad.');
  }

  disconnect(): void {}
}

export default registerWebModule(SideDeckLinkModule, 'SideDeckLink');
