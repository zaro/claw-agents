import { Browser, BrowserContext, LaunchOptions } from 'playwright';
export declare class BrowserManager {
    private profileName;
    private profilePath;
    private browser;
    private context;
    constructor(profileName?: string);
    ensureProfile(): Promise<void>;
    launch(options?: LaunchOptions): Promise<BrowserContext>;
    newPage(): Promise<import("playwright").Page>;
    close(): Promise<void>;
    getContext(): BrowserContext | null;
    getBrowser(): Browser | null;
}
