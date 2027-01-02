import { Alert } from 'react-native';

export function confirmForget(macName: string, onConfirm: () => void) {
  Alert.alert(
    `Forget ${macName}?`,
    `${macName} will be disconnected. Scan the pairing code again to reconnect.`,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Forget', style: 'destructive', onPress: onConfirm },
    ]
  );
}
