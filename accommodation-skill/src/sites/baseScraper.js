export class BaseScraper {
    constructor(browserManager, siteName) {
        this.browserManager = browserManager;
        this.siteName = siteName;
        this.page = null;
    }

    async init() {
        this.page = await this.browserManager.newPage();
        await this.page.setDefaultTimeout(30000);
    }

    async login(email) {
        throw new Error('login() must be implemented by subclass');
    }

    async verifyOTP(otp) {
        throw new Error('verifyOTP() must be implemented by subclass');
    }

    async search(location, startDate, endDate) {
        throw new Error('search() must be implemented by subclass');
    }

    async getPropertyDetails(url) {
        throw new Error('getPropertyDetails() must be implemented by subclass');
    }

    async searchByPropertyName(name, location, startDate, endDate) {
        throw new Error('searchByPropertyName() must be implemented by subclass');
    }

    async close() {
        if (this.page) {
            await this.page.close();
            this.page = null;
        }
    }

    async waitForSelector(selector, options = {}) {
        await this.page.waitForSelector(selector, { state: 'visible', timeout: 10000, ...options });
    }

    async click(selector) {
        await this.page.click(selector);
    }

    async fill(selector, value) {
        await this.page.fill(selector, value);
    }

    async getText(selector) {
        return await this.page.textContent(selector);
    }

    async getAttribute(selector, attribute) {
        return await this.page.getAttribute(selector, attribute);
    }

    async goto(url) {
        await this.page.goto(url, { waitUntil: 'networkidle' });
        await this.page.bringToFront();
    }
}
