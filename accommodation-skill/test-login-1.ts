import { createAgent } from './src/index.js';

const agent = await createAgent('accommodation');

await agent.login('booking.com', 'user@example.com');
