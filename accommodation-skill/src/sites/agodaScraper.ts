import type {  LoginResult, SearchResult, PropertyDetails } from './baseScraper.ts';
import { BaseScraper } from './baseScraper.ts';
import { BrowserManager } from '../browserManager.ts';

export class AgodaScraper extends BaseScraper {
    constructor(browserManager: BrowserManager) {
        super(browserManager, 'agoda.com');
        this.baseUrl = 'https://www.agoda.com';
    }

    async login(email: string): Promise<LoginResult> {
        try {
            await this.goto(this.baseUrl);
            await this.page!.waitForTimeout(2000);

            await this.page!.click('button[data-element-name="header-sign-in-cta"]');
            await this.waitForSelector('input[type="email"], input[name="email"]');

            const emailInput = await this.page!.$('input[type="email"]') || await this.page!.$('input[name="email"]');
            await emailInput!.fill(email);

            await this.click('button[type="submit"], button:has-text("Continue")');
            await this.page!.waitForTimeout(2000);

            return { success: true, message: 'Email submitted. Please provide the OTP code.' };
        } catch (error) {
            return { success: false, message: error instanceof Error ? error.message : 'Unknown error' };
        }
    }

    async verifyOTP(otp: string): Promise<LoginResult> {
        try {
            await this.waitForSelector('input[type="text"][maxlength="1"], input.otp-input');
            
            const otpInputs = await this.page!.$$('input[type="text"][maxlength="1"]');
            if (otpInputs.length === 0) {
                const otpField = await this.page!.$('input.otp-input, input[name="otp"]');
                if (otpField) {
                    await otpField.fill(otp);
                }
            } else {
                for (let i = 0; i < otp.length && i < otpInputs.length; i++) {
                    await otpInputs[i].fill(otp[i]);
                }
            }

            await this.page!.waitForTimeout(1000);
            await this.click('button[type="submit"], button:has-text("Sign In")');

            await this.page!.waitForTimeout(3000);

            const isLoggedIn = await this.page!.$('button[data-element-name="header-sign-in-cta"]') === null;
            return { success: isLoggedIn, message: isLoggedIn ? 'Login successful' : 'Login failed - invalid OTP' };
        } catch (error) {
            return { success: false, message: error instanceof Error ? error.message : 'Unknown error' };
        }
    }

    async search(location: string, startDate: string, endDate: string): Promise<SearchResult> {
        try {
            await this.goto(this.baseUrl);
            await this.page!.waitForTimeout(2000);

            await this.fill('input[placeholder*="Search"]', location);

            await this.page!.waitForTimeout(500);

            await this.click('button[data-selenium="search-button"]');
            await this.page!.waitForTimeout(3000);

            await this.page!.waitForSelector('.PropertyCard', { timeout: 10000 });

            const results = await this.page!.$$eval('.PropertyCard', (cards): SearchResult['results'] => {
                return cards.slice(0, 5).map(card => {
                    const title = card.querySelector('.PropertyCard__title')?.textContent?.trim() || '';
                    const location = card.querySelector('.PropertyCard__location')?.textContent?.trim() || '';
                    const price = card.querySelector('.PropertyCard__price')?.textContent?.trim() || '';
                    const link = card.querySelector('a')?.href || '';
                    const rating = card.querySelector('.PropertyCard__rating')?.textContent?.trim() || '';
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
                const title = document.querySelector('h1')?.textContent?.trim() || '';
                const location = document.querySelector('[data-element-name="property-address"]')?.textContent?.trim() || '';
                const price = document.querySelector('[data-element-name="price-summary"]')?.textContent?.trim() || '';
                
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
