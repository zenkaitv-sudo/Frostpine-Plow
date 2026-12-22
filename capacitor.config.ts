import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.frostpine.plow',
  appName: 'Frostpine Plow',
  // Vite's production build output; `npm run android:sync` rebuilds it and copies it into the app.
  webDir: 'dist',
  // Shown behind the WebView while the game boots (matches the splash screen).
  backgroundColor: '#0b1422',
  plugins: {
    SystemBars: {
      // Full-screen game. MainActivity keeps the bars hidden (an edge swipe shows them briefly).
      hidden: true,
      // index.html declares viewport-fit=cover; the UI keeps clear of notches via env(safe-area-inset-*).
      // Telling the plugin up front avoids a layout jump on launch.
      initialViewportFitValueHint: 'cover',
    },
  },
};

export default config;
