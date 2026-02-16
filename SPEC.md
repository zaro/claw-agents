# Find accommodation agent skill

In this folder I want you to create new agent skill. Here is what the skill should be able to do :

1. Control a browser via playwright ( preferable brave or chromium). They should use a configurable  browser profile, which should be created automatically if it doesn't exist.
2. For now only 3 sites: booking.com, agoda.com, trip.com
3. the playwright scripts should support the following  flow for the agent for specific websites:
  - Login:
     - Agent asks, for email
     - login 1st step -  all sites login works with email otp, so the script should take an email, populate it and click the login button.
     - Agent asks for OTP that was received by email
     - login 2nd step - populate provided user OTP that was received by email and return success/fail status to the agent
  - search:
     - prompt with location and a period ( start, end date), the agent will use the query  to search in all supported sites
     - agent returns the top 5 results from each site
  - compare:
     - when given a link to  a specific property on one of the supported sites, it should fetch the information about it ( name, location, start and end date , price for the period) from the page  
     - use the extracted information to search for the same property with same dates, on the rest of the supported sites
     - agent returns as na answer the prices/availability for the specific date for all supported  sites
