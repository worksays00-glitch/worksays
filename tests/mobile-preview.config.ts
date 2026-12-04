import {defineConfig,devices} from '@playwright/test';
export default defineConfig({testDir:'./mobile-preview',workers:1,outputDir:'../test-results-mobile',use:{baseURL:'http://127.0.0.1:3200',...devices['iPhone 13'],defaultBrowserType:'chromium'},webServer:{command:'python -m http.server 3200 --bind 127.0.0.1 --directory ../apps/mobile/web-preview',url:'http://127.0.0.1:3200',reuseExistingServer:false}});

