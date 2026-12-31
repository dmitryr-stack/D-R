import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
export const tick = () => { if (Platform.OS !== 'web') void Haptics.selectionAsync(); };
export const success = () => { if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); };
