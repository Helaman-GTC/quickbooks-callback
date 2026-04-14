import fs from 'fs';
import path from 'path';
import express from 'express';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;
const tokensFile = process.env.TOKENS_FILE || './data/quickbooks-tokens.json';
const clientId = process.env.QUICKBOOKS_CLIENT_ID;
const clientSecret = process.env.QUICKBOOKS_CLIENT_SECRET;
const redirectUri = process.env.QUICKBOOKS_REDIRECT_URI;

function ensureParentDir(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

async function exchangeCodeForTokens(code) {
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const response = await fetch('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri
    })
  });

  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Token exchange failed: ${response.status} ${text}`);
  }

  if (!response.ok) {
    throw new Error(`Token exchange failed: ${response.status} ${JSON.stringify(data)}`);
  }

  return data;
}

app.get('/', (_req, res) => {
  res.type('text/plain').send('QuickBooks callback service is running.');
});

app.get('/quickbooks/callback', async (req, res) => {
  const { code, realmId, state, error, error_description: errorDescription } = req.query;

  if (error) {
    return res.status(400).send(`QuickBooks auth error: ${error}${errorDescription ? ` - ${errorDescription}` : ''}`);
  }

  if (!clientId || !clientSecret || !redirectUri) {
    return res.status(500).send('Missing QuickBooks environment variables.');
  }

  if (!code || !realmId) {
    return res.status(400).send('Missing code or realmId from Intuit callback.');
  }

  try {
    const tokenData = await exchangeCodeForTokens(code);
    const payload = {
      savedAt: new Date().toISOString(),
      realmId,
      state: state || null,
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      expires_in: tokenData.expires_in,
      x_refresh_token_expires_in: tokenData.x_refresh_token_expires_in,
      token_type: tokenData.token_type
    };

    ensureParentDir(tokensFile);
    fs.writeFileSync(tokensFile, JSON.stringify(payload, null, 2));

    res.type('html').send(`<!doctype html>
<html>
  <head><meta charset="utf-8"><title>QuickBooks Connected</title></head>
  <body style="font-family: Arial, sans-serif; padding: 32px;">
    <h2>QuickBooks connected</h2>
    <p>Realm ID: <strong>${realmId}</strong></p>
    <p>Tokens were saved on the server. You can close this tab.</p>
  </body>
</html>`);
  } catch (err) {
    console.error(err);
    res.status(500).send(`Auth failed: ${err.message}`);
  }
});

app.listen(port, () => {
  console.log(`QuickBooks callback listening on port ${port}`);
});
