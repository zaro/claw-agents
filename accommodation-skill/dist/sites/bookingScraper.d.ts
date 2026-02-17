import { BaseScraper, LoginResult, SearchResult, PropertyDetails } from './baseScraper.js';
import { BrowserManager } from '../browserManager.js';
export declare class BookingScraper extends BaseScraper {
    LOGIN_BUTTON_SELECTOR: string;
    constructor(browserManager: BrowserManager);
    login(email: string): Promise<LoginResult>;
    verifyOTP(otp: string): Promise<LoginResult>;
    search(location: string, startDate: string, endDate: string): Promise<SearchResult>;
    getPropertyDetails(url: string): Promise<PropertyDetails>;
    searchByPropertyName(name: string, location: string, startDate: string, endDate: string): Promise<SearchResult>;
    private selectDate;
}
