---
name: accommodation
description: Find accommodation across booking.com, agoda.com, trip.com with login, search, and compare capabilities
---

# Accommodation Skill

This skill provides tools for searching and comparing accommodations across major booking sites.

## Capabilities

1. **Login** - Login to booking sites using email OTP
2. **Search** - Search accommodations by location and dates
3. **Compare** - Compare a property across all supported sites

## Usage

```javascript
import { createAgent } from './accommodation-skill/src/index.js';

const agent = await createAgent('accommodation');

// Login to a site
await agent.login('booking.com', 'user@example.com');
// Then provide OTP
await agent.verifyOTP('booking.com', '123456');

// Search for accommodations
const results = await agent.search('Paris', '2026-03-01', '2026-03-07');
// Returns top 5 results from each site

// Compare a property
const comparison = await agent.compare('https://www.booking.com/hotel/...');
// Returns prices from all sites

await agent.close();
```

## Supported Sites

- booking.com
- agoda.com  
- trip.com
