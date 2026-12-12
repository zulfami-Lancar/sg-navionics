/**
 * Phase 2 Mobile Packaging Configuration (Capacitor for Android & iOS)
 * Run `npx cap add android` / `npx cap add ios` inside apps/web-pwa when ready for store builds.
 */
const config = {
  appId: 'sg.navionics.app',
  appName: 'SG-Navionics',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#081320',
    },
  },
};

export default config;
