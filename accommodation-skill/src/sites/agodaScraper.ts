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

    private parseDate(dateStr: string): Date {
        return new Date(dateStr);
    }

    async search(location: string, startDate: string, endDate: string): Promise<SearchResult> {
        try {
            await this.goto(this.baseUrl);
            await this.page!.waitForTimeout(2000);

            const start = this.parseDate(startDate);
            const end = this.parseDate(endDate);

            await this.page!.fill('#textInput', location);
            await this.page!.waitForTimeout(1000);

            const dropDownSelectors=[
                `[role="option"][data-text="${location}"]`,
                `[role="option"][data-testid="topDestinationListItem"]`,
            ]
            for(const dropdownSelector of dropDownSelectors){
                const dropdown = await this.page!.$(dropdownSelector);
                if (dropdown) {
                    await dropdown.click();
                    await this.page!.waitForTimeout(500);
                    break;
                }
            }

            await this.click('#check-in-box');
            await this.page!.waitForTimeout(300);

            await this.page!.waitForSelector('[data-selenium-date]', { timeout: 5000 });

            const startDateStr = start.toISOString().split('T')[0];
            const endDateStr = end.toISOString().split('T')[0];

            await this.click(`[data-selenium-date="${startDateStr}"]`);
            await this.page!.waitForTimeout(300);

            await this.click(`[data-selenium-date="${endDateStr}"]`);
            await this.page!.waitForTimeout(500);

            const context = this.browserManager.getContext();
            if (context) {
                const pagesBefore = context.pages().length;
                try {
                   const [newPage] =  await Promise.all([
                        context.waitForEvent('page', { timeout: 5000 }),
                        this.click('button[data-element-name="search-button"]'),
                    ]);
                    this.page = newPage;
                    await this.page.waitForLoadState();
                } catch {
                    throw new Error("Failed to find tab with search results")
                }
            }

            await this.page!.waitForSelector('.PropertyCard', { timeout: 15000 });

            // Need to scroll so that list is populated
            await this.page!.evaluate(() => {
                window.scrollTo(0, 500);
            });
            await this.page!.waitForTimeout(2000);
            await this.page!.evaluate(() => {
                window.scrollTo(0, 900);
            });
            await this.page!.waitForTimeout(2000);

            const results = await this.page!.$$eval('.PropertyCard', (cards): SearchResult['results'] => {
                const validCards = cards
                    .map(card => {
                        const title = card.querySelector('h3[data-selenium="hotel-name"]')?.textContent?.trim() || '';
                        const location = card.querySelector('[data-selenium="area-city-text"]')?.textContent?.trim() || '';
                        const priceEl = card.querySelector('[data-selenium="display-price"]');
                        const currencyEl = card.querySelector('[data-selenium="hotel-currency"]');
                        const price = priceEl && currencyEl 
                            ? `${currencyEl.textContent?.trim() || ''} ${priceEl.textContent?.trim() || ''}`
                            : '';
                        const linkEl = card.querySelector('a.PropertyCard__Link') as HTMLAnchorElement | null;
                        const link = linkEl?.href || '';
                        const ratingEl = card.querySelector('[data-selenium="property-card-review"]');
                        const rating = ratingEl?.textContent?.trim() || '';
                        return { title, location, price, link, rating };
                    })
                    .filter(result => result.title && result.link);
                return validCards.slice(0, 5);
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

            const currentUrl = this.page!.url();
            const urlObj = new URL(currentUrl);
            const startDate = urlObj.searchParams.get('checkIn') || '';
            const endDate = urlObj.searchParams.get('checkOut') || '';

            const details = await this.page!.evaluate(() => {
                const title = document.querySelector('h1[data-selenium="hotel-header-name"]')?.textContent?.trim() || '';
                const location = document.querySelector('[data-selenium="hotel-address-map"]')?.textContent?.trim() || '';

                const roomElements = document.querySelectorAll('[data-selenium="MasterRoom"]');
                const prices: Array<{ type: string; price: string; currency: string }> = [];

                roomElements.forEach(room => {
                    const typeEl = room.querySelector('[data-selenium="masterroom-title-name"]');
                    const type = typeEl?.textContent?.trim() || '';

                    const priceContainer = room.querySelector('[data-selenium="PriceDisplay"]');
                    if (priceContainer) {
                        const currencyEl = priceContainer.querySelector('span:first-child');
                        const priceEl = priceContainer.querySelector('span:last-child');
                        const currency = currencyEl?.textContent?.trim() || '';
                        const price = priceEl?.textContent?.trim() || '';

                        if (type && price) {
                            prices.push({ type, price, currency });
                        }
                    }
                });

                return { title, location, prices };
            });

            return { success: true, ...details, startDate, endDate, url };
        } catch (error) {
            return { success: false, message: error instanceof Error ? error.message : 'Unknown error', url };
        }
    }

    async searchByPropertyName(name: string, location: string, startDate: string, endDate: string): Promise<SearchResult> {
        return await this.search(name, startDate, endDate);
    }
}
