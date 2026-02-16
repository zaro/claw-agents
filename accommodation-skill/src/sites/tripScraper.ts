import { BaseScraper, LoginResult, SearchResult, PropertyDetails } from './baseScraper.js';
import { BrowserManager } from '../browserManager.js';

export class TripScraper extends BaseScraper {
    constructor(browserManager: BrowserManager) {
        super(browserManager, 'trip.com');
        this.baseUrl = 'https://www.trip.com';
    }

    async login(email: string): Promise<LoginResult> {
        try {
            await this.goto(this.baseUrl);
            await this.page!.waitForTimeout(2000);

            await this.page!.click('.login-btn, [data-testid="login-btn"]');
            await this.waitForSelector('input[type="email"], input[placeholder*="email"]');

            await this.fill('input[type="email"], input[placeholder*="email"]', email);
            await this.click('button[type="submit"], .login-submit-btn');

            await this.page!.waitForTimeout(2000);

            return { success: true, message: 'Email submitted. Please provide the OTP code.' };
        } catch (error) {
            return { success: false, message: error instanceof Error ? error.message : 'Unknown error' };
        }
    }

    async verifyOTP(otp: string): Promise<LoginResult> {
        try {
            await this.waitForSelector('input[type="text"], input.otp-input, input[name="code"]');
            
            const otpInputs = await this.page!.$$('input[type="text"]');
            if (otpInputs.length > 0) {
                for (let i = 0; i < otp.length && i < otpInputs.length; i++) {
                    await otpInputs[i].fill(otp[i]);
                }
            } else {
                const otpField = await this.page!.$('input.otp-input, input[name="code"]');
                if (otpField) {
                    await otpField.fill(otp);
                }
            }

            await this.page!.waitForTimeout(1000);
            await this.click('button[type="submit"], .login-submit-btn');

            await this.page!.waitForTimeout(3000);

            const isLoggedIn = await this.page!.$('.login-btn, [data-testid="login-btn"]') === null;
            return { success: isLoggedIn, message: isLoggedIn ? 'Login successful' : 'Login failed - invalid OTP' };
        } catch (error) {
            return { success: false, message: error instanceof Error ? error.message : 'Unknown error' };
        }
    }

    async search(location: string, startDate: string, endDate: string): Promise<SearchResult> {
        try {
            await this.goto(this.baseUrl);
            await this.page!.waitForTimeout(2000);

            await this.fill('input[placeholder*="destination"], input[name="keyword"]', location);

            await this.page!.waitForTimeout(500);

            const dateInputs = await this.page!.$$('input[type="date"]');
            if (dateInputs.length >= 2) {
                await dateInputs[0].fill(startDate);
                await dateInputs[1].fill(endDate);
            }

            await this.click('.search-btn, button[type="submit"]');
            await this.page!.waitForTimeout(3000);

            await this.page!.waitForSelector('.hotel-item, .property-card', { timeout: 10000 });

            const results = await this.page!.$$eval('.hotel-item, .property-card', (cards): SearchResult['results'] => {
                return cards.slice(0, 5).map(card => {
                    const title = card.querySelector('.hotel-name, .title')?.textContent?.trim() || '';
                    const location = card.querySelector('.location, .address')?.textContent?.trim() || '';
                    const price = card.querySelector('.price, .hotel-price')?.textContent?.trim() || '';
                    const link = card.querySelector('a')?.href || '';
                    const rating = card.querySelector('.rating, .score')?.textContent?.trim() || '';
                    return { title, location, price, link, rating };
                });
            });

            return { success: true, results };
        } catch (error) {
            return { success: false, message: error instanceof Error ? error.message : 'Unknown error', results: [] };
        }
    }

    async getPropertyDetails(url: string): Promise<PropertyDetails> {
        try {
            await this.goto(url);
            await this.page!.waitForTimeout(3000);

            const details = await this.page!.evaluate(() => {
                const title = document.querySelector('h1, .hotel-name')?.textContent?.trim() || '';
                const location = document.querySelector('.address, .location')?.textContent?.trim() || '';
                const price = document.querySelector('.price, .hotel-price')?.textContent?.trim() || '';
                
                return { title, location, price };
            });

            return { success: true, ...details, url };
        } catch (error) {
            return { success: false, message: error instanceof Error ? error.message : 'Unknown error', url };
        }
    }

    async searchByPropertyName(name: string, location: string, startDate: string, endDate: string): Promise<SearchResult> {
        return await this.search(location, startDate, endDate);
    }
}
