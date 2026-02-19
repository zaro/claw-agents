import type { Page } from 'playwright';
import { BrowserManager } from '../browserManager.ts';

export interface LoginResult {
    success: boolean;
    message: string;
}

export interface SearchResult {
    success: boolean;
    results: PropertyCard[];
    message?: string;
}

export interface PropertyCard {
    title: string;
    location: string;
    price: string;
    link: string;
    rating: string;
}

export interface RoomPrice {
    type: string;
    price: string;
    currency: string;
}

export interface PropertyDetails {
    success: boolean;
    title?: string;
    location?: string;
    prices?: RoomPrice[];
    startDate?: string;
    endDate?: string;
    url: string;
    message?: string;
    site?: string;
}

export abstract class BaseScraper {
    protected browserManager: BrowserManager;
    protected siteName: string;
    protected page: Page | null = null;
    protected baseUrl: string = '';

    constructor(browserManager: BrowserManager, siteName: string) {
        this.browserManager = browserManager;
        this.siteName = siteName;
    }

    async init(): Promise<void> {
        this.page = await this.browserManager.newPage();
        await this.page.setDefaultTimeout(30000);
    }

    abstract login(email: string): Promise<LoginResult>;
    abstract verifyOTP(otp: string): Promise<LoginResult>;
    abstract search(location: string, startDate: string, endDate: string): Promise<SearchResult>;
    abstract getPropertyDetails(url: string): Promise<PropertyDetails>;
    abstract searchByPropertyName(name: string, location: string, startDate: string, endDate: string): Promise<SearchResult>;

    async close(): Promise<void> {
        if (this.page) {
            await this.page.close();
            this.page = null;
        }
    }

    protected async waitForSelector(selector: string, options: { state?: 'visible' | 'attached' | 'hidden' | 'detached'; timeout?: number } = {}): Promise<void> {
        await this.page!.waitForSelector(selector, { state: 'visible', timeout: 10000, ...options });
    }

    protected async click(selector: string, options?: {delay?: number| undefined}): Promise<void> {
        await this.page!.click(selector, options);
    }

    protected async fill(selector: string, value: string): Promise<void> {
        await this.page!.fill(selector, value);
    }

    protected getByText(text: string, options?:{exact?: boolean;} ){
        return this.page!.getByText(text, options);
    }


    protected async typeByPlaceholder(placeholder: string, value: string): Promise<void> {
        await this.page?.getByPlaceholder(placeholder).pressSequentially(value);
    }

    protected async typeByAriaLabel(label: string, value: string): Promise<void> {
        await this.page?.locator(`[aria-label="${label}"]`).pressSequentially(value);
    }


    protected async getText(selector: string): Promise<string | null> {
        return await this.page!.textContent(selector);
    }

    protected async getAttribute(selector: string, attribute: string): Promise<string | null> {
        return await this.page!.getAttribute(selector, attribute);
    }

    protected async goto(url: string): Promise<void> {
        await this.page!.goto(url, { waitUntil: 'domcontentloaded' });
        await this.page!.bringToFront();
    }

    protected normalizeCurrency(currency: string){
        if(currency ==='€'){
            return 'EUR';
        }
        if(currency ==='$'){
            return 'USD';
        }
        return currency;
    }
}
