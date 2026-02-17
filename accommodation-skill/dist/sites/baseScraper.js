export class BaseScraper {
    browserManager;
    siteName;
    page = null;
    baseUrl = '';
    constructor(browserManager, siteName) {
        this.browserManager = browserManager;
        this.siteName = siteName;
    }
    async init() {
        this.page = await this.browserManager.newPage();
        await this.page.setDefaultTimeout(30000);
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
    getByText(text, options) {
        return this.page.getByText(text, options);
    }
    async typeByPlaceholder(placeholder, value) {
        await this.page?.getByPlaceholder(placeholder).pressSequentially(value);
    }
    async typeByAriaLabel(label, value) {
        await this.page?.locator(`[aria-label="${label}"]`).pressSequentially(value);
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
