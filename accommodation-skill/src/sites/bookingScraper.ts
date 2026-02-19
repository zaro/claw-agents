import type {  LoginResult, SearchResult, PropertyDetails } from './baseScraper.ts';
import { BaseScraper } from './baseScraper.ts';
import { BrowserManager } from '../browserManager.ts';
import type { Locator } from 'playwright';

export class BookingScraper extends BaseScraper {
    LOGIN_BUTTON_SELECTOR = 'a[data-testid="header-sign-in-button"]';
    constructor(browserManager: BrowserManager) {
        super(browserManager, 'booking.com');
        this.baseUrl = 'https://www.booking.com';
    }

    async login(email: string): Promise<LoginResult> {
        try {
            await this.goto(this.baseUrl);
            await this.page!.waitForTimeout(2000);

            await this.page!.click(this.LOGIN_BUTTON_SELECTOR);
            await this.waitForSelector('input[name="username"]');

            await this.fill('input[name="username"]', email);
            await this.click('button[type="submit"]');

            await this.page!.waitForTimeout(2000);
            return { success: true, message: 'Email submitted. Please provide the OTP code.' };
        } catch (error) {
            return { success: false, message: error instanceof Error ? error.message : 'Unknown error' };
        }
    }

    async verifyOTP(otp: string): Promise<LoginResult> {
        try {
            await this.waitForSelector('input[name="code_0"]');
            for(let i = 0; i < 6; i++){
                await this.fill(`input[name="code_${i}"]`, otp[i]);
                await this.page!.waitForTimeout(70 + Math.random()*130);
            }

            await this.click('button[type="submit"]');

            await this.page!.waitForLoadState('networkidle');

            const isLoggedIn = await this.page!.$(this.LOGIN_BUTTON_SELECTOR) === null;
            return { success: isLoggedIn, message: isLoggedIn ? 'Login successful' : 'Login failed - invalid OTP' };
        } catch (error) {
            return { success: false, message: error instanceof Error ? error.message : 'Unknown error' };
        }
    }

    async search(location: string, startDate: string, endDate: string): Promise<SearchResult> {
        try {
            const start = new Date(startDate);
            const end = new Date(endDate);

            if (isNaN(start.getTime()) || isNaN(end.getTime())) {
                return { success: false, message: 'Invalid date format', results: [] };
            }

            const startDateStr = start.toISOString().split('T')[0];
            const endDateStr = end.toISOString().split('T')[0];

            await this.goto(this.baseUrl);
            await this.page!.waitForTimeout(2000);

            await this.fill('input[name="ss"]', location);
            // await this.page!.waitForTimeout(500);

            try {
                const autocomplete0 = this.page!.locator('li#autocomplete-result-0');
                await autocomplete0.waitFor({ timeout: 2000});
                await autocomplete0.click();
            } catch{
            }

            await this.page!.locator('button[data-testid="searchbox-dates-container"]').click();
            await this.page!.waitForTimeout(500);

            const calendar = this.page!.locator('[data-testid="searchbox-datepicker-calendar"]');
            await calendar.waitFor();

            await this.selectDate(startDateStr, calendar);
            await this.selectDate(endDateStr, calendar);

            await this.click('button[type="submit"]');
            try{
            await this.getByText('View all properties').click({timeout: 5000});
            }catch{

            }

            await this.page!.waitForSelector('[data-testid="property-card"]', { timeout: 10000 });

            const results = await this.page!.$$eval('[data-testid="property-card"]', (cards): SearchResult['results'] => {
                return cards.slice(0, 5).map(card => {
                    const title = card.querySelector('[data-testid="title"]')?.textContent?.trim() || '';
                    const location = card.querySelector('[data-testid="subtitle"]')?.textContent?.trim() || '';
                    const price = card.querySelector('[data-testid="price-and-discounted-price"]')?.textContent?.trim() || '';
                    const link = card.querySelector('a')?.href || '';
                    const rating = card.querySelector('[data-testid="review-score"]')?.textContent?.trim() || '';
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

            const currentUrl = this.page!.url();
            const urlObj = new URL(currentUrl);
            const checkin = urlObj.searchParams.get('checkin') || '';
            const checkout = urlObj.searchParams.get('checkout') || '';

            const details = await this.page!.evaluate(() => {
                const titleEl = document.querySelector('[data-testid="PropertyHeaderDesktop-wrapper"] h2');
                const title = titleEl?.textContent?.trim() || '';
                const locationEl = document.querySelector('[data-testid="PropertyHeaderAddressDesktop-wrapper"] button div');
                const location = locationEl?.textContent?.trim() || '';

                const rows = document.querySelectorAll('#hprt-table tbody tr');
                const prices: Array<{ type: string; price: string; currency: string }> = [];
                
                rows.forEach(row => {
                    const typeEl = row.querySelector('.hprt-table-cell-roomtype .hprt-roomtype-icon-link');
                    const type = typeEl?.textContent?.trim() || '';
                    
                    const priceEl = row.querySelector('.hprt-table-cell-price .bui-price-display__value');
                    const priceText = priceEl?.textContent?.trim() || '';
                    
                    const match = priceText.match(/([A-Z]{3})\s+(\d+(?:\.\d+)?)/);
                    if (match && type) {
                        prices.push({
                            type,
                            currency: match[1],
                            price: match[2]
                        });
                    }
                });

                return { title, location, prices };
            });

            return { success: true, ...details, startDate: checkin, endDate: checkout, url };
        } catch (error) {
            return { success: false, message: error instanceof Error ? error.message : 'Unknown error', url };
        }
    }

    async searchByPropertyName(name: string, location: string, startDate: string, endDate: string): Promise<SearchResult> {
        return await this.search(name, startDate, endDate);
    }

    private async selectDate(dateStr: string, calendar: Locator): Promise<void> {
        const targetDate = new Date(dateStr);
        const targetMonth = targetDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
        const targetDay = targetDate.getDate();

        while (true) {
            const monthHeader = await calendar.locator('h3').first().textContent();
            if (monthHeader === targetMonth) {
                break;
            }

            const nextButton = calendar.locator('button[aria-label="Next month"]');
            if (await nextButton.isVisible()) {
                await nextButton.click();
                await this.page!.waitForTimeout(300);
            } else {
                break;
            }
        }

        const dateCell = calendar.locator(`span[data-date="${dateStr}"]:not([aria-disabled="true"])`);
        await dateCell.click();
        await this.page!.waitForTimeout(300);
    }
}
