import { router } from 'expo-router';

// Go back after saving. If the screen was opened directly (a link, a refresh),
// there's nothing to go back to, so go to the Today screen instead.
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
