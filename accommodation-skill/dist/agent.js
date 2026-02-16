import { BrowserManager } from './browserManager.js';
import { BookingScraper } from './sites/bookingScraper.js';
import { AgodaScraper } from './sites/agodaScraper.js';
import { TripScraper } from './sites/tripScraper.js';
import { DEFAULT_PROFILE_NAME } from './config.js';
const SCRAPER_CLASSES = {
    'booking.com': BookingScraper,
    'agoda.com': AgodaScraper,
    'trip.com': TripScraper
};
export class AccommodationAgent {
    browserManager;
    scrapers;
    initialized;
    constructor(profileName = 'accommodation-skill') {
        this.browserManager = new BrowserManager(profileName);
        this.scrapers = {};
        this.initialized = false;
    }
    async initialize() {
        if (this.initialized)
            return;
        await this.browserManager.launch({ headless: false });
        for (const [site, ScraperClass] of Object.entries(SCRAPER_CLASSES)) {
            const scraper = new ScraperClass(this.browserManager);
            await scraper.init();
            this.scrapers[site] = scraper;
        }
        this.initialized = true;
    }
    async login(site, email) {
        await this.initialize();
        const scraper = this.scrapers[site];
        if (!scraper) {
            return { success: false, message: `Site ${site} not supported` };
        }
        return await scraper.login(email);
    }
    async verifyOTP(site, otp) {
        const scraper = this.scrapers[site];
        if (!scraper) {
            return { success: false, message: `Site ${site} not supported` };
        }
        return await scraper.verifyOTP(otp);
    }
    async search(location, startDate, endDate) {
        await this.initialize();
        const results = {};
        for (const [site, scraper] of Object.entries(this.scrapers)) {
            try {
                const searchResults = await scraper.search(location, startDate, endDate);
                results[site] = searchResults;
            }
            catch (error) {
                results[site] = {
                    success: false,
                    message: error instanceof Error ? error.message : 'Unknown error',
                    results: []
                };
            }
        }
        return results;
    }
    async compare(propertyUrl) {
        await this.initialize();
        let sourceSite = null;
        let sourceScraper = null;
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
        const { title, location, price: sourcePrice } = details;
        const comparison = {
            success: true,
            source: {
                site: sourceSite,
                url: propertyUrl,
                title: title || '',
                location: location || '',
                price: sourcePrice || ''
            },
            results: {}
        };
        for (const [site, scraper] of Object.entries(this.scrapers)) {
            if (site === sourceSite)
                continue;
            try {
                const searchResults = await scraper.searchByPropertyName(title || '', location || '', '', '');
                comparison.results[site] = searchResults;
            }
            catch (error) {
                comparison.results[site] = {
                    success: false,
                    message: error instanceof Error ? error.message : 'Unknown error',
                    results: []
                };
            }
        }
        return comparison;
    }
    async close() {
        for (const scraper of Object.values(this.scrapers)) {
            await scraper.close();
        }
        await this.browserManager.close();
        this.initialized = false;
    }
}
export async function createAgent(profileName = DEFAULT_PROFILE_NAME) {
    return new AccommodationAgent(profileName);
}
