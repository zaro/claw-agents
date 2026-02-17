import { Page } from 'playwright';
import { BrowserManager } from '../browserManager.js';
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
export interface PropertyDetails {
    success: boolean;
    title?: string;
    location?: string;
    price?: string;
    url: string;
    message?: string;
}
export declare abstract class BaseScraper {
    protected browserManager: BrowserManager;
    protected siteName: string;
    protected page: Page | null;
    protected baseUrl: string;
    constructor(browserManager: BrowserManager, siteName: string);
    init(): Promise<void>;
    abstract login(email: string): Promise<LoginResult>;
    abstract verifyOTP(otp: string): Promise<LoginResult>;
    abstract search(location: string, startDate: string, endDate: string): Promise<SearchResult>;
    abstract getPropertyDetails(url: string): Promise<PropertyDetails>;
    abstract searchByPropertyName(name: string, location: string, startDate: string, endDate: string): Promise<SearchResult>;
    close(): Promise<void>;
    protected waitForSelector(selector: string, options?: {
        state?: 'visible' | 'attached' | 'hidden' | 'detached';
        timeout?: number;
    }): Promise<void>;
    protected click(selector: string): Promise<void>;
    protected fill(selector: string, value: string): Promise<void>;
    protected getByText(text: string, options?: {
        exact?: boolean;
    }): import("playwright").Locator;
    protected typeByPlaceholder(placeholder: string, value: string): Promise<void>;
    protected typeByAriaLabel(label: string, value: string): Promise<void>;
    protected getText(selector: string): Promise<string | null>;
    protected getAttribute(selector: string, attribute: string): Promise<string | null>;
    protected goto(url: string): Promise<void>;
}
