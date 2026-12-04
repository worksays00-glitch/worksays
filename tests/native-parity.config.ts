import {defineConfig,devices} from '@playwright/test';
import path from 'node:path';
export default defineConfig({testDir:'./native-parity',workers:1,timeout:180000,outputDir:'../test-results-native-parity',use:{baseURL:'http://127.0.0.1:3202',...devices['Pixel 7'],trace:'retain-on-failure'},webServer:{command:'python -m http.server 3202 --bind 127.0.0.1 --directory apps/mobile/web-parity',cwd:path.resolve(__dirname,'..'),url:'http://127.0.0.1:3202',reuseExistingServer:true}});
