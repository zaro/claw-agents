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
4. **Open** - Open browser for manual interaction

## Executable Commands

All commands are in the `scripts/` directory. The first optional argument is the profile name (defaults to `default`).

### Open Browser
```bash
./scripts/open [profile]
# Example: ./scripts/open accommodation
```

### Login
```bash
./scripts/login [profile] <site> <email>
# Example: ./scripts/login booking.com user@example.com
```

### Verify OTP
```bash
./scripts/verify [profile] <site> <otp>
# Example: ./scripts/verify booking.com 123456
```

### Search
```bash
./scripts/search [profile] <location> <startDate> <endDate>
# Example: ./scripts/search Paris 2026-03-01 2026-03-07
```

### Compare
```bash
./scripts/compare [profile] <propertyUrl>
# Example: ./scripts/compare "https://www.booking.com/hotel/paris"
```

## Output Format

All commands output JSON results. Example search output:
```json
{
  "booking.com": {
    "success": true,
    "results": [
      {
        "title": "Hotel Name",
        "location": "Paris",
        "price": "$100",
        "link": "https://...",
        "rating": "4.5"
      }
    ]
  }
}
```

## Supported Sites

- booking.com
- agoda.com  
- trip.com
