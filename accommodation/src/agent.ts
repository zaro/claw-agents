import { BrowserManager } from './browserManager.ts';
import { BookingScraper } from './sites/bookingScraper.ts';
import { AgodaScraper } from './sites/agodaScraper.ts';
import { TripScraper } from './sites/tripScraper.ts';
import type {  LoginResult, SearchResult, PropertyDetails } from './sites/baseScraper.ts';
import { BaseScraper } from './sites/baseScraper.ts';
import { DEFAULT_PROFILE_NAME } from './config.ts';

const SCRAPER_CLASSES: Record<string, new (browserManager: BrowserManager) => BaseScraper> = {
    'booking.com': BookingScraper,
    'agoda.com': AgodaScraper,
    'trip.com': TripScraper
};

export interface ComparisonResult {
    success: boolean;
    source: {
        site: string;
        url: string;
        title: string;
        location: string;
        price: string;
        startDate?: string;
        endDate?: string;
    };
    results: Record<string, SearchResult>;
    message?: string;
}

export class AccommodationAgent {
    private browserManager: BrowserManager;
    private scrapers: Record<string, BaseScraper>;
    private initialized: boolean;

    constructor(profileName: string = 'accommodation-skill') {
        this.browserManager = new BrowserManager(profileName);
        this.scrapers = {};
        this.initialized = false;
    }

    async initialize(): Promise<void> {
        if (this.initialized) return;
        
        await this.browserManager.launch({ headless: false });
        
        for (const [site, ScraperClass] of Object.entries(SCRAPER_CLASSES)) {
            const scraper = new ScraperClass(this.browserManager);
            await scraper.init();
            this.scrapers[site] = scraper;
        }
        
        this.initialized = true;
    }

    async login(site: string, email: string): Promise<LoginResult> {
        await this.initialize();
        
        const scraper = this.scrapers[site];
        if (!scraper) {
            return { success: false, message: `Site ${site} not supported` };
        }
        
        return await scraper.login(email);
    }

    async verifyOTP(site: string, otp: string): Promise<LoginResult> {
        const scraper = this.scrapers[site];
        if (!scraper) {
            return { success: false, message: `Site ${site} not supported` };
        }
        
        return await scraper.verifyOTP(otp);
    }

    async search(location: string, startDate: string, endDate: string): Promise<Record<string, SearchResult>> {
        await this.initialize();
        
        const results: Record<string, SearchResult> = {};
        
        for (const [site, scraper] of Object.entries(this.scrapers)) {
            try {
                const searchResults = await scraper.search(location, startDate, endDate);
                results[site] = searchResults;
            } catch (error) {
                results[site] = { 
                    success: false, 
                    message: error instanceof Error ? error.message : 'Unknown error', 
                    results: [] 
                };
            }
        }
        
        return results;
    }

    async compare(propertyUrl: string): Promise<ComparisonResult> {
        await this.initialize();
        
        let sourceSite: string | null = null;
        let sourceScraper: BaseScraper | null = null;
        
        for (const [site, scraper] of Object.entries(this.scrapers)) {
            if (propertyUrl.includes(site)) {
                sourceSite = site;
                sourceScraper = scraper;
                break;
            }
        }
        
        if (!sourceScraper || !sourceSite) {
            return { success: false, message: 'Could not identify the site from the URL', source: { site: '', url: '', title: '', location: '', price: '' }, results: {} };
        }
        
        const details = await sourceScraper.getPropertyDetails(propertyUrl);
        
        if (!details.success) {
            return { success: false, message: `Failed to get property details: ${details.message}`, source: { site: sourceSite, url: propertyUrl, title: '', location: '', price: '' }, results: {} };
        }
        
        const { title, location, prices, startDate, endDate } = details;
        const sourcePrice = prices && prices.length > 0 
            ? `${prices[0].currency} ${prices[0].price}` 
            : '';
        
        const comparison: ComparisonResult = {
            success: true,
            source: {
                site: sourceSite,
                url: propertyUrl,
                title: title || '',
                location: location || '',
                price: sourcePrice || '',
                startDate, 
                endDate,
                
            },
            results: {}
        };

        if(!startDate || !endDate){
            return {
                success: false,
                source: {
                    site: sourceSite,
                    url: propertyUrl,
                    title: title || '',
                    location: location || '',
                    price: sourcePrice || '',
                    startDate, 
                    endDate,
                    
                },
                results: {
                    all: {
                        success: false,
                        results: [],
                        message: 'Invalid Dates',
                    }
                }
            };
        }
        
        for (const [site, scraper] of Object.entries(this.scrapers)) {
            if (site === sourceSite) continue;
            
            try {
                const searchResults = await scraper.searchByPropertyName(title || '', location || '', startDate, endDate);
                
                const normalizedName = (title || '').toLowerCase().trim();
                const matchingResults = searchResults.results.filter(property => 
                    property.title.toLowerCase().includes(normalizedName) ||
                    normalizedName.includes(property.title.toLowerCase())
                );
                
                comparison.results[site] = {
                    success: true,
                    results: searchResults.results
                };
            } catch (error) {
                comparison.results[site] = { 
                    success: false, 
                    message: error instanceof Error ? error.message : 'Unknown error', 
                    results: [] 
                };
            }
        }
        
        return comparison;
    }

    async getPropertyDetails(propertyUrl: string): Promise<PropertyDetails> {
        await this.initialize();
        
        let sourceSite: string | null = null;
        let sourceScraper: BaseScraper | null = null;
        
        for (const [site, scraper] of Object.entries(this.scrapers)) {
            if (propertyUrl.includes(site)) {
                sourceSite = site;
                sourceScraper = scraper;
                break;
            }
        }
        
        if (!sourceScraper || !sourceSite) {
            return { success: false, message: 'Could not identify the site from the URL', url: propertyUrl };
        }

        const details = await sourceScraper.getPropertyDetails(propertyUrl);
        return { ...details, site: sourceSite };
    }

    async close(): Promise<void> {
        for (const scraper of Object.values(this.scrapers)) {
            await scraper.close();
        }
        await this.browserManager.close();
        this.initialized = false;
    }
}

export async function createAgent(profileName?: string | undefined): Promise<AccommodationAgent> {
    return new AccommodationAgent(profileName ??  DEFAULT_PROFILE_NAME);
}
