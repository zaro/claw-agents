import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { DEFAULT_PROFILE_NAME } from './config.js';
const PROFILES_DIR = path.join(process.cwd(), 'profiles');
export class BrowserManager {
    profileName;
    profilePath;
    browser = null;
    context = null;
    constructor(profileName = DEFAULT_PROFILE_NAME) {
        this.profileName = profileName;
        this.profilePath = path.join(PROFILES_DIR, profileName);
    }
    async ensureProfile() {
        if (!fs.existsSync(PROFILES_DIR)) {
            fs.mkdirSync(PROFILES_DIR, { recursive: true });
        }
        if (!fs.existsSync(this.profilePath)) {
            fs.mkdirSync(this.profilePath, { recursive: true });
        }
    }
    async launch(options = {}) {
        await this.ensureProfile();
        const contextOptions = {
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            viewport: { width: 1280, height: 720 },
            locale: 'en-US',
            timezoneId: 'America/New_York',
            ...options
        };
        const launchOptions = {
            headless: false,
            channel: 'chromium',
            args: [
                '--disable-blink-features=AutomationControlled',
                '--no-sandbox'
            ],
            ...options
        };
        this.context = await chromium.launchPersistentContext(this.profilePath, { ...launchOptions, ...contextOptions });
        this.browser = this.context.browser();
        return this.context;
    }
    async newPage() {
        if (!this.context) {
            await this.launch();
        }
        return await this.context.newPage();
    }
    async close() {
        if (this.context) {
            await this.context.close();
            this.context = null;
        }
        this.browser = null;
    }
    getContext() {
        return this.context;
    }
    getBrowser() {
        return this.browser;
    }
}
