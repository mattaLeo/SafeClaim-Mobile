import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.safeclaim.mobile',
  appName: 'SafeClaim',
  webDir: 'www',
  server: {
    androidScheme: 'https'
  }
};

export default config;
