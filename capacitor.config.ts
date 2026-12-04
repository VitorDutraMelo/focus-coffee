import type { CapacitorConfig } from '@capacitor/cli';

// Android build of the same web app (single codebase). Assets are bundled from ./dist,
// so the app works fully offline; nothing is loaded from a server.
const config: CapacitorConfig = {
  appId: 'com.focuscoffee.app',
  appName: 'Focus Coffee',
  webDir: 'dist',
  android: {
    // Release builds never allow WebView debugging.
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SystemBars: {
      // Edge-to-edge (required on Android 15+): the web layout pads itself with env(safe-area-inset-*).
      insetsHandling: 'native',
      initialViewportFitValueHint: 'cover',
      style: 'DEFAULT',
    },
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#1A8CFF',
      showSpinner: false,
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_focus',
      iconColor: '#1A8CFF',
    },
  },
};

export default config;
