import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.onurmaden.bookmatch',
  appName: 'Onur Maden Bookmatch',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
}

export default config
