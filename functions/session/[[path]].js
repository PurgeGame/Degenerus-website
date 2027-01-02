/**
 * `/session/*` — the Discord + wallet session service, as a Cloudflare Pages Function over D1.
 *
 * This replaces the destroyed `api.degener.us` Express app (degenerette-simulator/server). Three
 * things are genuinely rewritten; everything else is the original logic with an async driver:
 *
 *   1. SESSIONS. express-session + a SQLite `sessions` table -> stateless HMAC-signed cookies
 *      (_lib/session.js). No session table, no expiry sweep, no write per request.
 *   2. SIGNATURES. `ethers.verifyMessage` -> the SAME function, vendored for the Workers runtime
 *      (_vendor/ethers-session.mjs). Deliberately not a `@noble` reimplementation: the message
 *      prefixing and recovery must not move, because a difference there is an auth bug.
 *   3. SCHEMA. `ensurePlayerColumns()`'s runtime ALTER TABLE -> db/migrations/d1/0001_init.sql.
 *
 * ⭐ SAME ORIGIN. The old service lived on a different hostname, so its cookie had to be
 * SameSite=None and the OAuth popup's cookie jar could diverge from the app's fetch jar — the
 * `discordLinkToken` one-use ticket exists to bridge exactly that. Served from the site's own
 * origin, the cookie is SameSite=Lax and the two share a jar. The ticket is kept anyway: the
 * client already sends it, and it still carries the wallet binding through a redirect chain.
 *
 * Bindings (see db/SESSION-D1-RUNBOOK.md):
 *   env.SESSIONS_DB          D1 database
 *   env.SESSION_SECRET       HMAC key for the cookie
 *   env.DISCORD_CLIENT_ID / _SECRET / _REDIRECT_URI
 *   env.DISCORD_GUILD_ID / _BOT_TOKEN   (optional: auto-join the guild)
 *   env.FRONTEND_REDIRECT    where the OAuth callback returns the player
 */

import { getAddress, isAddress, verifyMessage } from './_vendor/ethers-session.mjs';
import {
  COOKIE_NAME, clearCookieHeader, cookieHeader, openSession, readCookie, sealSession,
} from './_lib/session.js';
import {
  getPlayerByAddress, getPlayerByDiscordId,
  getProfilesByAddresses, sanitizePlayer, upsertPlayerAuth,
} from './_lib/store.js';

const WALLET_LINK_TTL_SECONDS = 10 * 60;
const LOGIN_TTL_SECONDS = 10 * 60;

// `_headers` does not reach Function responses, so the site-wide security headers are set here.
// These responses are JSON, plain text or redirects: nothing in them may run, embed or frame.
const SECURITY_HEADERS = {
  'strict-transport-security': 'max-age=15552000; includeSubDomains',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'cross-origin-resource-policy': 'same-origin',
  'cache-control': 'no-store',
};

const respond = (body, status, headers = {}) => new Response(body, { status, headers: { ...SECURITY_HEADERS, ...headers } });
const json = (body, status = 200, headers = {}) =>
  respond(JSON.stringify(body), status, { 'content-type': 'application/json; charset=utf-8', ...headers });
const text = (body, status = 200) => respond(body, status, { 'content-type': 'text/plain; charset=utf-8' });
const redirect = (location) => respond(null, 302, { location });
const empty = (headers = {}) => respond(null, 204, headers);

const randomHex = (bytes) => [...crypto.getRandomValues(new Uint8Array(bytes))]
  .map((byte) => byte.toString(16).padStart(2, '0')).join('');

/**
 * EIP-4361 (Sign-In with Ethereum). Naming the domain is what lets a wallet warn when a page on
 * ANOTHER domain asks for this signature; the old free-form text could be relayed by any phishing
 * page. ⛔ The address must be EIP-55 and every line is part of the format: wallets parse it.
 */
function signInMessage({ domain, uri, address, chainId, nonce, issuedAt, expirationTime }) {
  return `${domain} wants you to sign in with your Ethereum account:\n${address}\n\n`
    + 'Sign in to Degenerus to link this wallet to your Discord profile.\n\n'
    + `URI: ${uri}\nVersion: 1\nChain ID: ${chainId}\nNonce: ${nonce}\n`
    + `Issued At: ${issuedAt}\nExpiration Time: ${expirationTime}`;
}

async function readSession(request, env) {
  return (await openSession(env.SESSION_SECRET, readCookie(request, COOKIE_NAME))) ?? {};
}

async function withSession(response, env, session) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) if (!headers.has(name)) headers.set(name, value);
  headers.append('set-cookie', cookieHeader(await sealSession(env.SESSION_SECRET, session)));
  return new Response(response.body, { status: response.status, headers });
}

async function body(request) {
  try { return await request.json(); } catch { return {}; }
}

/**
 * The wallet-link ticket: a short-lived signed token carrying the address, passed through the
 * Discord popup's URL.
 *
 * ⛔ It is bound to the browser that earned it. A bare signed address would be a link anyone can
 * forward: send a victim `/session/auth/discord?walletLink=<your ticket>` and their Discord login
 * would be written onto YOUR wallet. The ticket therefore carries a random id that is also kept in
 * the session cookie of the browser that verified the wallet, and it is honoured only there.
 * (Both requests are on this origin, so the popup shares the app's cookie jar.)
 */
const issueWalletLinkTicket = (env, address, linkId) =>
  sealSession(env.SESSION_SECRET, { walletLink: String(address).toLowerCase(), linkId },
    { maxAgeSeconds: WALLET_LINK_TTL_SECONDS });

async function consumeWalletLinkTicket(env, ticket, session) {
  const payload = await openSession(env.SESSION_SECRET, ticket);
  const address = typeof payload?.walletLink === 'string' ? payload.walletLink : null;
  if (!address || typeof payload.linkId !== 'string' || !payload.linkId) return null;
  if (session?.walletLinkId !== payload.linkId || session?.walletAddress !== address) return null;
  return address;
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const route = url.pathname.replace(/^\/session/, '') || '/';
  const db = env.SESSIONS_DB;
  // Defer cookie HMAC verification until an authenticated route actually needs session state,
  // keeping public routes (/health, /api/profiles, /api/player/by-discord/:id, logouts) free of WebCrypto overhead.
  let sessionPromise;
  const getSession = () => (sessionPromise ??= readSession(request, env));

  // ---- health -------------------------------------------------------------
  if (route === '/health') {
    // Report the binding too: a Function that is live but unbound answers every other route with
    // a 500 that looks like an outage, and this is the one place to see which it is.
    let database = 'unbound';
    if (db) {
      try { await db.prepare('SELECT 1').first(); database = 'ok'; } catch { database = 'error'; }
    }
    return json({ ok: database === 'ok', database, discord: Boolean(env.DISCORD_CLIENT_ID) });
  }

  if (!db) return json({ error: 'Session database not bound' }, 500);

  // ---- Discord OAuth ------------------------------------------------------
  if (route === '/auth/discord' && request.method === 'GET') {
    if (!env.DISCORD_CLIENT_ID || !env.DISCORD_REDIRECT_URI) return text('Discord OAuth not configured.', 500);
    const session = await getSession();
    const next = { ...session };
    const walletLink = url.searchParams.get('walletLink');
    if (walletLink) {
      const linked = await consumeWalletLinkTicket(env, walletLink, session);
      if (!linked) return text('This wallet link has expired or belongs to another browser. Return to Degenerus and try again.', 400);
      next.walletAddress = linked;
    }
    next.discordState = crypto.randomUUID();
    const params = new URLSearchParams({
      client_id: env.DISCORD_CLIENT_ID,
      redirect_uri: env.DISCORD_REDIRECT_URI,
      response_type: 'code',
      scope: 'identify guilds.join',
      state: next.discordState,
    });
    return withSession(redirect(`https://discord.com/api/oauth2/authorize?${params}`), env, next);
  }

  if (route === '/auth/discord/callback' && request.method === 'GET') {
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    if (!code || !state) return text('Invalid OAuth state.', 400);
    const session = await getSession();
    // ⛔ CSRF: the state must match the one this browser was issued. Comparing against a missing
    // session state would make any state valid, so an absent one fails here too.
    if (!session.discordState || state !== session.discordState) {
      return text('Invalid OAuth state.', 400);
    }
    if (!env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET || !env.DISCORD_REDIRECT_URI) {
      return text('Discord OAuth not configured.', 500);
    }
    try {
      const tokenResponse = await fetch('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: env.DISCORD_CLIENT_ID,
          client_secret: env.DISCORD_CLIENT_SECRET,
          grant_type: 'authorization_code',
          code,
          redirect_uri: env.DISCORD_REDIRECT_URI,
        }),
      });
      const token = await tokenResponse.json();
      if (!token.access_token) return text('Failed to get access token.', 400);

      const user = await (await fetch('https://discord.com/api/users/@me', {
        headers: { authorization: `Bearer ${token.access_token}` },
      })).json();

      const avatarUrl = user.avatar
        ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`
        : `https://cdn.discordapp.com/embed/avatars/${Number(user.discriminator || 0) % 5}.png`;

      if (env.DISCORD_GUILD_ID && env.DISCORD_BOT_TOKEN) {
        // Best-effort, exactly as before: a failed guild join must not fail the login.
        await fetch(`https://discord.com/api/guilds/${env.DISCORD_GUILD_ID}/members/${user.id}`, {
          method: 'PUT',
          headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, 'content-type': 'application/json' },
          body: JSON.stringify({ access_token: token.access_token }),
        }).catch(() => {});
      }

      const next = {
        ...session,
        discordState: undefined,
        user: { id: user.id, username: String(user.global_name || user.username || ''), avatarUrl },
      };
      if (next.walletAddress) {
        await upsertPlayerAuth(db, next.walletAddress, { user: next.user });
      }
      const frontend = env.FRONTEND_REDIRECT || url.origin;
      return withSession(redirect(`${frontend}/?discord=connected`), env, next);
    } catch {
      return text('Discord OAuth failed.', 500);
    }
  }

  if (route === '/auth/discord/me' && request.method === 'GET') {
    const session = await getSession();
    if (!session.user) return json({ user: null }, 401);
    return json({ user: session.user });
  }

  if (route === '/auth/discord/logout' && request.method === 'POST') {
    return empty({ 'set-cookie': clearCookieHeader() });
  }

  // ---- wallet -------------------------------------------------------------
  if (route === '/api/wallet/nonce' && request.method === 'POST') {
    const payload = await body(request);
    const address = String(payload.address ?? '').trim().toLowerCase();
    if (!address || !isAddress(address)) return json({ error: 'Invalid address' }, 400);
    const session = await getSession();
    const chainId = Number(payload.chainId);
    const now = Date.now();
    const message = signInMessage({
      domain: url.host,
      uri: url.origin,
      address: getAddress(address),
      chainId: Number.isSafeInteger(chainId) && chainId > 0 ? chainId : 1,
      nonce: randomHex(16),
      issuedAt: new Date(now).toISOString(),
      expirationTime: new Date(now + LOGIN_TTL_SECONDS * 1000).toISOString(),
    });
    // The pending sign-in lives in THIS browser's signed cookie, not in a row keyed by address:
    // asking for a nonce writes nothing to the database, and nobody can replace (and so break)
    // another person's pending sign-in. The player row is created only after a valid signature.
    const next = { ...session, login: { address, message, exp: Math.floor(now / 1000) + LOGIN_TTL_SECONDS } };
    return withSession(json({ message, address: getAddress(address) }), env, next);
  }

  if (route === '/api/wallet/verify' && request.method === 'POST') {
    const payload = await body(request);
    const address = String(payload.address ?? '').trim().toLowerCase();
    const signature = String(payload.signature ?? '');
    if (!address || !isAddress(address) || !signature) return json({ error: 'Invalid payload' }, 400);

    const session = await getSession();
    const login = session.login;
    if (!login || login.address !== address || typeof login.message !== 'string'
      || !(Number(login.exp) * 1000 > Date.now())) {
      return json({ error: 'Sign-in expired. Try again.' }, 400);
    }

    let recovered;
    try { recovered = verifyMessage(login.message, signature); }
    catch { return json({ error: 'Invalid signature' }, 400); }
    if (recovered.toLowerCase() !== address) return json({ error: 'Signature mismatch' }, 401);

    // ⛔ Single use: the response's cookie no longer carries the pending sign-in.
    const { login: _used, ...rest } = session;
    const next = { ...rest, walletAddress: address, walletLinkId: crypto.randomUUID() };
    const player = await upsertPlayerAuth(db, address, {
      user: next.user ?? null,
      referrerCode: payload.referrerCode,
    });

    return withSession(json({
      player: sanitizePlayer(player),
      discordLinkToken: await issueWalletLinkTicket(env, address, next.walletLinkId),
    }), env, next);
  }

  if (route === '/api/wallet/logout' && request.method === 'POST') {
    return empty({ 'set-cookie': clearCookieHeader() });
  }

  // ---- player reads -------------------------------------------------------
  if (route === '/api/player' && request.method === 'GET') {
    const session = await getSession();
    if (!session.walletAddress) return json({ error: 'Wallet not connected' }, 401);
    return json({ player: sanitizePlayer(await getPlayerByAddress(db, session.walletAddress)) });
  }

  // Public: a Discord ID to the wallet that linked it, for gifting from the deity desk. Only the
  // public profile fields: balances, scores, referral codes and the row id stay private.
  const byDiscord = route.match(/^\/api\/player\/by-discord\/([0-9]{1,32})$/);
  if (byDiscord && request.method === 'GET') {
    const player = await getPlayerByDiscordId(db, byDiscord[1]);
    if (!player) return json({ player: null }, 404);
    const profile = { eth_address: player.eth_address, discord_name: player.discord_name, discord_avatar: player.discord_avatar };
    return json({ address: player.eth_address, player: profile });
  }

  if (route === '/api/profiles' && (request.method === 'GET' || request.method === 'POST')) {
    const addresses = request.method === 'POST'
      ? (await body(request)).addresses
      : (url.searchParams.get('addresses') ?? '').split(',');
    // Bound the request: this is a public read and the list is caller-supplied.
    const list = (Array.isArray(addresses) ? addresses : []).slice(0, 500);
    return json({ profiles: await getProfilesByAddresses(db, list) });
  }

  return json({ error: 'Not found' }, 404);
}

export const __testing = { issueWalletLinkTicket, consumeWalletLinkTicket, getAddress };
