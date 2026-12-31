import { Stack } from 'expo-router';

/** One main screen; everything else opens as a system sheet on top of it. */
export function SheetStack({ sheets }: { sheets: string[] }) {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      {sheets.map((name) => <Stack.Screen key={name} name={name} options={{ presentation: 'formSheet', sheetAllowedDetents: [0.75, 1], sheetGrabberVisible: true, sheetCornerRadius: 30 }} />)}
    </Stack>
  );
}
