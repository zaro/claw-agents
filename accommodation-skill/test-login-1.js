import { createAgent } from './src/index.js';
import readline from  'readline/promises';

async function readInput() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const input = await rl.question('Enter OTP: ');
  rl.close();
  return input;
}

const agent = await createAgent('accommodation');

const SITE = 'agoda.com';
const EMAIL = 'svetlozar@broken-by-design.art'

// Login to a site
await agent.login(SITE, EMAIL);

const otp = await readInput();


const result = await agent.verifyOTP(SITE, otp)

console.log("done:", result)
await agent.close();
