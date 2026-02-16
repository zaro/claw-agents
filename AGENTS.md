# AGENTS.md - Accommodation Skill

## Project Overview

This is a TypeScript project using Playwright for browser automation. It provides accommodation search and price comparison across booking.com, agoda.com, and trip.com.

## Commands

### Build & Type Checking
```bash
npm run build        # Compile TypeScript to dist/
npm run typecheck    # Type-check without emitting
```

### Testing
```bash
npm test             # Run test-login-1.ts (main test file)
```

To run a single test file, use `tsx` directly:
```bash
npx tsx test-login-1.ts
```

### Open Browser for Manual Interaction
```bash
./scripts/open                    # Open browser with 'default' profile
./scripts/open -p accommodation   # Open browser with 'accommodation' profile
```

## Code Style Guidelines

### TypeScript Configuration
- Target: ES2022
- Module: NodeNext
- Module resolution: NodeNext
- Strict mode enabled
- Always use `.js` extension in imports (required for ES modules)

### Imports
- Use named exports: `import { Foo } from './foo.js';`
- Group imports logically: external (playwright), then internal
- Use type-only imports where appropriate: `import type { Type } from './types.js';`

### Naming Conventions
- **Classes**: PascalCase (e.g., `BookingScraper`, `BrowserManager`)
- **Interfaces**: PascalCase with descriptive names (e.g., `LoginResult`, `SearchResult`)
- **Variables/functions**: camelCase
- **Constants**: UPPER_SNAKE_CASE for configuration values
- **Files**: kebab-case (e.g., `base-scraper.ts`)

### Formatting
- 4-space indentation (no tabs)
- Single quotes for strings
- Trailing commas in multi-line objects/arrays
- No semicolons at end of statements

### Class Structure
```typescript
export class MyClass {
    private privateField: string;
    protected protectedField: number;
    public publicField: boolean;
    
    constructor(param: string) {
        this.privateField = param;
    }
    
    public async myMethod(): Promise<void> {
        // implementation
    }
    
    protected async helperMethod(): Promise<string> {
        return 'result';
    }
}
```

### Abstract Base Classes
Follow the pattern in `baseScraper.ts`:
- Use `abstract` keyword for base classes
- Protected members for shared functionality
- Abstract methods that subclasses must implement

### Error Handling
- Use try/catch blocks for async operations
- Check error type with `instanceof Error`
- Return result objects with `success: boolean` and `message?: string`
- Never throw unhandled exceptions in production code

```typescript
try {
    const result = await scraper.search(...);
    return result;
} catch (error) {
    return { 
        success: false, 
        message: error instanceof Error ? error.message : 'Unknown error',
        results: []
    };
}
```

### Interface Definitions
Define interfaces for all data structures:
```typescript
export interface MyResult {
    success: boolean;
    data?: MyData;
    message?: string;
}
```

### Playwright Patterns
- Use `waitForSelector` with explicit state options
- Use non-null assertion (`!`) carefully - check for null first
- Set timeouts explicitly: `page.setDefaultTimeout(30000)`
- Use `networkidle` wait for page loads

### Browser Profiles
- Profiles stored in `./profiles/` directory
- Auto-created if they don't exist
- Use `BrowserManager` class to manage browser instances

## Project Structure
```
accommodation-skill/
├── src/
│   ├── index.ts           # Main exports
│   ├── agent.ts           # AccommodationAgent class
│   ├── browserManager.ts  # Browser/profile management
│   ├── config.ts         # Configuration constants
│   └── sites/
│       ├── baseScraper.ts     # Abstract base class
│       ├── bookingScraper.ts
│       ├── agodaScraper.ts
│       └── tripScraper.ts
├── scripts/              # Executable commands
│   ├── open               # Open browser for manual interaction
│   ├── login              # Initiate login to a site
│   ├── verify             # Verify OTP
│   ├── search             # Search accommodations
│   └── compare            # Compare property across sites
├── profiles/              # Browser profiles (gitignored)
├── dist/                  # Compiled output
├── package.json
└── tsconfig.json
```

## Executable Commands (scripts/)

All commands output JSON. Profile is optional via `-p` or `--profile` flag (defaults to `default`):

```bash
./scripts/open [-p profile]                              # Open browser
./scripts/login [-p profile] <site> <email>             # Login
./scripts/verify [-p profile] <site> <otp>               # Verify OTP
./scripts/search [-p profile] <loc> <start> <end>        # Search
./scripts/compare [-p profile] <url>                     # Compare property
```

## Common Patterns

### Running a Manual Test
```typescript
import { createAgent } from './src/index.js';

const agent = await createAgent('test-profile');
await agent.login('booking.com', 'user@example.com');
// Enter OTP manually when prompted
const otp = await readOTPFromStdin();
await agent.verifyOTP('booking.com', otp);
const results = await agent.search('Paris', '2024-06-01', '2024-06-07');
await agent.close();
```

### Adding a New Site
1. Create new scraper class extending `BaseScraper`
2. Implement all abstract methods
3. Register in `SCRAPER_CLASSES` in `agent.ts`
4. Export from `index.ts`
