# QuickBooks public callback

Tiny HTTPS callback service for Intuit production OAuth.

## What this is for
Intuit production OAuth will not accept `localhost` as the redirect URI. This service gives Green Tech a real public HTTPS callback such as:

`https://qbo.green-techconstruction.com/quickbooks/callback`

That callback receives the Intuit auth code, exchanges it for tokens, and saves the tokens to a JSON file on the server.

## Files
- `server.js` — Express server with `/quickbooks/callback`
- `.env.example` — required environment variables
- `package.json` — tiny dependency list

## Environment variables
Copy `.env.example` to `.env` and fill in:
- `QUICKBOOKS_CLIENT_ID`
- `QUICKBOOKS_CLIENT_SECRET`
- `QUICKBOOKS_REDIRECT_URI`
- `TOKENS_FILE` (optional)

Recommended redirect URI:

`https://qbo.green-techconstruction.com/quickbooks/callback`

## Run locally
```bash
npm install
cp .env.example .env
npm start
```

## Deploy options
### Option A, recommended: simple Node host or VPS
Any public Node host works. After deploy:
1. Point `qbo.green-techconstruction.com` to the host
2. Add this redirect URI in Intuit production app settings:
   `https://qbo.green-techconstruction.com/quickbooks/callback`
3. Start auth again

### Option B: Vercel
Vercel can host this, but serverless file storage is not durable. Good for testing, not ideal for long-term token storage unless you swap `TOKENS_FILE` for a database or secret store.

If using Vercel:
1. Deploy this folder as a Node project
2. Set the environment variables in Vercel
3. Use `qbo.green-techconstruction.com` as a custom domain
4. Change token storage from local file to a durable store before relying on it long-term

## Best long-term Green Tech path
1. Create subdomain: `qbo.green-techconstruction.com`
2. Host this callback on a small public Node service
3. Set Intuit production redirect URI to:
   `https://qbo.green-techconstruction.com/quickbooks/callback`
4. Re-run OAuth
5. Once tokens are good, wire the token file back into Helaman's QBO sync flow

## Note
The current main website appears to be on Wix. That is fine for the marketing site, but a dedicated callback subdomain on a small Node host is the cleaner long-term OAuth path.
