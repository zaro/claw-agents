import type { LoginResult, SearchResult, PropertyDetails, RoomPrice } from './baseScraper.ts';
import { BaseScraper } from './baseScraper.ts';
import { BrowserManager } from '../browserManager.ts';

export class TripScraper extends BaseScraper {
    constructor(browserManager: BrowserManager) {
        super(browserManager, 'trip.com');
        this.baseUrl = 'https://www.trip.com';
    }

    async login(email: string): Promise<LoginResult> {
        try {
            await this.goto(this.baseUrl);
            await this.page!.waitForTimeout(2000);

            await this.page!.click('.mc-lhd-login-btn');
            await this.waitForSelector('input[placeholder*="email"], input[placeholder*="e-mel"]');

            await this.fill('input[placeholder*="email"], input[placeholder*="e-mel"]', email);
            await this.click('button[type="submit"]');

            await this.page!.waitForTimeout(2000);

            return { success: true, message: 'Email submitted. Please provide the OTP code.' };
        } catch (error) {
            return { success: false, message: error instanceof Error ? error.message : 'Unknown error' };
        }
    }

    async verifyOTP(otp: string): Promise<LoginResult> {
        try {
            await this.waitForSelector('input[type="text"], input.otp-input, input[name="code"]');
            
            await this.waitForSelector('input[inputmode="numeric"]');
            
            await this.typeByAriaLabel("verification code input box", otp);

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

            await this.fill('#destinationInput', location);
            await this.page!.waitForTimeout(500);

            await this.click('#checkInInput');
            await this.page!.waitForTimeout(300);

            const checkInDate = new Date(startDate);
            const checkOutDate = new Date(endDate);
            const checkInDay = checkInDate.getDate();
            const checkOutDay = checkOutDate.getDate();
            const checkInMonth = checkInDate.getMonth();
            const checkInYear = checkInDate.getFullYear();
            const checkOutMonth = checkOutDate.getMonth();
            const checkOutYear = checkOutDate.getFullYear();

            const calendarMonthTitle = await this.page!.locator('.c-calendar-month__title').first().textContent();
            const monthYearMatch = calendarMonthTitle?.match(/(\w+)\s+(\d{4})/);
            const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            const currentMonth = months.findIndex(m => calendarMonthTitle?.includes(m));
            const currentYear = monthYearMatch ? parseInt(monthYearMatch[2], 10) : 0;

            let monthDiff = (checkInYear - currentYear) * 12 + (checkInMonth - currentMonth);
            for (let i = 0; i < Math.abs(monthDiff); i++) {
                if (monthDiff > 0) {
                    await this.page!.click('.c-calendar-icon-next');
                } else {
                    await this.page!.click('.c-calendar-icon-prev');
                }
                await this.page!.waitForTimeout(200);
            }

            await this.page!.locator('.c-calendar-month__days li').filter({ hasText: checkInDay.toString() }).first().click();
            await this.page!.waitForTimeout(200);

            const checkOutMonthDiff = (checkOutYear - checkInYear) * 12 + (checkOutMonth - checkInMonth);
            if (checkOutMonthDiff > 0) {
                for (let i = 0; i < checkOutMonthDiff; i++) {
                    await this.page!.click('.c-calendar-icon-next');
                    await this.page!.waitForTimeout(200);
                }
            }

            await this.page!.locator('.c-calendar-month__days li').filter({ hasText: checkOutDay.toString() }).first().click();
            await this.page!.waitForTimeout(300);

            await this.click('.tripui-online-btn');

            await this.page!.waitForTimeout(3000);

            await this.page!.waitForSelector('.hotel-card', { timeout: 10000 });

            const results = await this.page!.$$eval('.hotel-card', (cards): SearchResult['results'] => {
                return cards.slice(0, 5).map(card => {
                    const title = card.querySelector('.hotelName')?.textContent?.trim() || '';
                    const location = card.querySelector('.position-desc')?.textContent?.trim() || '';
                    const price = card.querySelector('.price-line .sale')?.textContent?.trim() || '';
                    const link = (card.querySelector('.hotelName') as HTMLAnchorElement)?.href || '';
                    const rating = card.querySelector('.comment-score .score')?.textContent?.trim() || '';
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
            const checkIn = urlObj.searchParams.get('checkin') || '';
            const checkOut = urlObj.searchParams.get('checkout') || '';


            const details = await this.page!.evaluate(() => {
                const title = document.querySelector('#trip_main_content h1')?.textContent?.trim() || '';
                const locationElement = document.querySelector('#trip_main_content span[aria-hidden=true]');
                const location = locationElement?.textContent?.trim() || '';

                const roomCards = document.querySelectorAll('[class^="commonRoomCard"]');
                const prices: { type: string; price: string; currency: string }[] = [];

                roomCards.forEach(card => {
                    const roomType = card.querySelector('[class^="commonRoomCard-title"]')?.textContent?.trim() || '';
                    const priceElement = card.querySelector('[class^="saleRoomItemBox-priceBox-displayPrice"]');
                    const priceText = priceElement?.textContent?.trim() || '';

                    if (roomType && priceText) {
                        const currencyMatch = priceText.match(/[^0-9.]+/);
                        const priceMatch = priceText.match(/[0-9.]+/);
                        prices.push({
                            type: roomType,
                            price: priceMatch ? priceMatch[0] : '',
                            currency: currencyMatch ? currencyMatch[0].trim() : ''
                        });
                    }
                });

                return { title, location, prices };
            });
            details.prices = details.prices.map(e => ({...e, currency: this.normalizeCurrency(e.currency)}));
            return { success: true, ...details, startDate: checkIn, endDate: checkOut, url };
        } catch (error) {
            return { success: false, message: error instanceof Error ? error.message : 'Unknown error', url };
        }
    }

    async searchByPropertyName(name: string, location: string, startDate: string, endDate: string): Promise<SearchResult> {
        return await this.search(location, startDate, endDate);
    }
}
