import * as Haptics from 'expo-haptics';
import * as SecureStore from 'expo-secure-store';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import SideDeckLink from '../../modules/side-deck-link/src/SideDeckLinkModule';
import {
  DeckButton,
  MacState,
} from '../../modules/side-deck-link/src/SideDeckLink.types';
import { parsePairingPayload } from '../utils/pairing';

const PAIRING_KEY = 'sidedeck.pairing';
const DEVICE_KEY = 'sidedeck.deviceId';
const MAC_NAME_KEY = 'sidedeck.macName';
const CONNECT_TIMEOUT_MS = 20000;

export type ScreenState = 'loading' | 'scan' | 'connecting' | 'connected';

type DeckSessionValue = {
  screen: ScreenState;
  status: string;
  macName: string;
  paired: boolean;
  buttons: DeckButton[];
  macState: MacState | null;
  onScanned: (data: string) => Promise<void>;
  pressButton: (button: DeckButton) => Promise<void>;
  forget: () => Promise<void>;
};

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(message));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

const DeckSessionContext = createContext<DeckSessionValue | null>(null);

async function deviceId() {
  const existing = await SecureStore.getItemAsync(DEVICE_KEY);
  if (existing) return existing;
  const created = `iphone-${Date.now()}`;
  await SecureStore.setItemAsync(DEVICE_KEY, created);
  return created;
}

export function DeckSessionProvider({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<ScreenState>('loading');
  const [status, setStatus] = useState('Looking for a saved pairing…');
  const [macName, setMacName] = useState('Mac');
  const [paired, setPaired] = useState(false);
  const [buttons, setButtons] = useState<DeckButton[]>([]);
  const [macState, setMacState] = useState<MacState | null>(null);
  const scanned = useRef(false);
  const screenRef = useRef(screen);
  const connectAttempt = useRef(0);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  const connectWith = useCallback(async (pairingJSON: string, savedMacName?: string | null) => {
    const attempt = ++connectAttempt.current;
    const label = savedMacName?.trim() || 'Mac';
    setMacName(label);
    setScreen('connecting');
    setStatus(`Connecting to ${label}…`);
    try {
      const welcome = await withTimeout(
        SideDeckLink.connect(pairingJSON, await deviceId()),
        CONNECT_TIMEOUT_MS,
        `Could not reach ${label}. Forget this Mac to pair a different one.`
      );
      if (attempt !== connectAttempt.current) return;
      setMacName(welcome.macName);
      await SecureStore.setItemAsync(MAC_NAME_KEY, welcome.macName);
      if (attempt !== connectAttempt.current) return;
      setButtons(welcome.buttons);
      setScreen('connected');
      setStatus(`Connected to ${welcome.macName}`);
    } catch (error) {
      if (attempt !== connectAttempt.current) return;
      SideDeckLink.disconnect();
      setScreen('scan');
      setStatus(error instanceof Error ? error.message : 'Could not connect.');
      scanned.current = false;
    }
  }, []);

  const restore = useCallback(async () => {
    const [saved, savedMacName] = await Promise.all([
      SecureStore.getItemAsync(PAIRING_KEY),
      SecureStore.getItemAsync(MAC_NAME_KEY),
    ]);
    if (!saved) {
      setPaired(false);
      setScreen('scan');
      setStatus('Scan the QR code on SideDeck Companion.');
      return;
    }
    setPaired(true);
    await connectWith(saved, savedMacName);
  }, [connectWith]);

  useEffect(() => {
    const subscription = SideDeckLink.addListener('onState', (state) => {
      setMacState(state);
      setStatus(state.mute ? 'Mac is muted' : 'Mac is unmuted');
    });
    const deckSubscription = SideDeckLink.addListener('onDeck', (deck) => {
      setButtons(deck.buttons);
    });
    void (async () => {
      await restore();
    })();
    return () => {
      subscription.remove();
      deckSubscription.remove();
      SideDeckLink.disconnect();
    };
  }, [restore]);

  const onScanned = useCallback(
    async (data: string) => {
      if (scanned.current || screenRef.current !== 'scan') return;
      scanned.current = true;
      try {
        parsePairingPayload(data);
        await SecureStore.setItemAsync(PAIRING_KEY, data);
        setPaired(true);
        await connectWith(data);
      } catch (error) {
        scanned.current = false;
        setStatus(error instanceof Error ? error.message : 'Could not read that QR code.');
      }
    },
    [connectWith]
  );

  const pressButton = useCallback(async (button: DeckButton) => {
    try {
      const state = await SideDeckLink.press(button.id);
      setMacState(state);
      setStatus(
        button.id === 'mute'
          ? state.mute
            ? 'Mac is muted'
            : 'Mac is unmuted'
          : `Ran ${button.label}`
      );
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'That button failed.');
    }
  }, []);

  const forget = useCallback(async () => {
    connectAttempt.current += 1;
    SideDeckLink.disconnect();
    await Promise.all([
      SecureStore.deleteItemAsync(PAIRING_KEY),
      SecureStore.deleteItemAsync(MAC_NAME_KEY),
    ]);
    scanned.current = false;
    setButtons([]);
    setMacState(null);
    setMacName('Mac');
    setPaired(false);
    setScreen('scan');
    setStatus('Scan the QR code on SideDeck Companion.');
  }, []);

  return (
    <DeckSessionContext.Provider
      value={{
        screen,
        status,
        macName,
        paired,
        buttons,
        macState,
        onScanned,
        pressButton,
        forget,
      }}
    >
      {children}
    </DeckSessionContext.Provider>
  );
}

export function useDeckSession() {
  const session = useContext(DeckSessionContext);
  if (!session) {
    throw new Error('useDeckSession must be used within DeckSessionProvider.');
  }
  return session;
}
