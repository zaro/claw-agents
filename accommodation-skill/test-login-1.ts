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


// const SITE = 'booking.com';
// const EMAIL = 'zarrro@gmail.com'

const SITE = 'trip.com';
const EMAIL = 'zarrro@gmail.com'


const agent = await createAgent('accommodation');

await agent.login(SITE, EMAIL);

const otp = await readInput();

const result = await agent.verifyOTP(SITE, otp)

console.log("done:", result)
// await agent.close();
