import { LoginResult, SearchResult } from './sites/baseScraper.js';
export interface ComparisonResult {
    success: boolean;
    source: {
        site: string;
        url: string;
        title: string;
        location: string;
        price: string;
    };
    results: Record<string, SearchResult>;
    message?: string;
}
export declare class AccommodationAgent {
    private browserManager;
    private scrapers;
    private initialized;
    constructor(profileName?: string);
    initialize(): Promise<void>;
    login(site: string, email: string): Promise<LoginResult>;
    verifyOTP(site: string, otp: string): Promise<LoginResult>;
    search(location: string, startDate: string, endDate: string): Promise<Record<string, SearchResult>>;
    compare(propertyUrl: string): Promise<ComparisonResult>;
    close(): Promise<void>;
}
export declare function createAgent(profileName?: string | undefined): Promise<AccommodationAgent>;
