import { BrowserManager } from './src/browserManager.js';
import { DEFAULT_PROFILE_NAME } from './src/config.js';

async function main() {
    const profileName = process.argv[2] || DEFAULT_PROFILE_NAME;
    console.log(`Opening browser with profile: ${profileName}`);
    
    const browserManager = new BrowserManager(profileName);
    await browserManager.launch({ headless: false });
    
    console.log('Browser opened. Press Ctrl+C to exit.');
    
    // Keep the process running
    process.on('SIGINT', async () => {
        console.log('\nClosing browser...');
        await browserManager.close();
        process.exit(0);
    });
}

main().catch(console.error);
