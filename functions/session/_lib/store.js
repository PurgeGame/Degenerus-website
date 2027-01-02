// D1 access for the session service — the port of degenerette-api's storage.js.
//
// D1 is SQLite, so every statement here is the original statement. What changed is only the
// driver: better-sqlite3's synchronous `.get()/.all()/.run()` become awaited D1 calls.

const CODE_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * ⛔ Same shape as the old generator: 8 chars, base36, uppercase. Codes are user-visible.
 * Drawn from crypto.getRandomValues (Math.random is predictable); bytes >= 252 are rejected so
 * every character is equally likely.
 */
function generateReferralCode() {
  let code = '';
  while (code.length < 8) {
    for (const byte of crypto.getRandomValues(new Uint8Array(16))) {
      if (byte < 252 && code.length < 8) code += CODE_ALPHABET[byte % 36];
    }
  }
  return code;
}

const PLAYER_FIELDS = ['id', 'eth_address', 'discord_id', 'discord_name', 'discord_avatar',
  'balance_wwxrp', 'activity_score_bps', 'referral_code', 'referrer_code',
  'affiliate_rakeback_bps', 'referral_locked', 'nonce'];

function serializePlayer(row) {
  if (!row) return null;
  return Object.fromEntries(PLAYER_FIELDS.map((field) => [field, row[field]]));
}

/** Strips `nonce` — the one field that must never reach a client. */
export function sanitizePlayer(row) {
  if (!row) return null;
  const { nonce, ...safe } = row;
  return safe;
}

export async function getPlayerByAddress(db, address) {
  const row = await db.prepare('SELECT * FROM players WHERE eth_address = ?').bind(address).first();
  return serializePlayer(row);
}

export async function getPlayerByDiscordId(db, discordId) {
  const row = await db.prepare(
    `SELECT * FROM players
       WHERE discord_id = ? AND eth_address IS NOT NULL AND eth_address != ''
       ORDER BY updated_at DESC, id DESC
       LIMIT 1`,
  ).bind(String(discordId)).first();
  return serializePlayer(row);
}

export async function getOrCreatePlayer(db, address) {
  const existing = await getPlayerByAddress(db, address);
  if (existing) return existing;
  // The retry loop is the original's: referral_code is UNIQUE and the code is random, so a
  // collision is a retry rather than an error.
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      const row = await db.prepare('INSERT INTO players (eth_address, referral_code) VALUES (?, ?) RETURNING *')
        .bind(address, generateReferralCode()).first();
      if (row) return serializePlayer(row);
      break;
    } catch (error) {
      if (attempt === 19) throw new Error('Failed to generate unique referral code');
    }
  }
  return getPlayerByAddress(db, address);
}

/**
 * Single-round-trip atomic player creation + optional Discord profile & one-time referrer binding.
 *
 * Collapses the 4-8 sequential D1 queries previously executed in `/api/wallet/verify` and
 * `/auth/discord/callback` into one `INSERT ... ON CONFLICT(eth_address) DO UPDATE ... RETURNING *`
 * while preserving:
 *   - 20-retry collision safety on `players.referral_code` UNIQUE constraint
 *   - `referral_locked` immutability (a referrer can only be set once)
 *   - self-referral rejection (both by `eth_address` and case-insensitive `referral_code`)
 *   - leaving `discord_*` and `updated_at` untouched when no mutation occurs
 */
export async function upsertPlayerAuth(db, address, { user = null, referrerCode = '' } = {}) {
  const hasUser = user ? 1 : 0;
  const discordId = user ? String(user.id) : null;
  const discordName = user ? String(user.username ?? '') : null;
  const discordAvatar = user ? String(user.avatarUrl ?? '') : null;
  const code = String(referrerCode || '').trim().toUpperCase();

  for (let attempt = 0; attempt < 20; attempt += 1) {
    let ownCode;
    do {
      ownCode = generateReferralCode();
    } while (code && ownCode === code);

    try {
      const row = !hasUser && !code
        ? await db.prepare(
          `INSERT INTO players (eth_address, referral_code)
           VALUES (?, ?)
           ON CONFLICT(eth_address) DO UPDATE SET
             eth_address = players.eth_address
           RETURNING *`,
        ).bind(address, ownCode).first()
        : await db.prepare(
          `INSERT INTO players (
             eth_address, referral_code, discord_id, discord_name, discord_avatar,
             referrer_code, referral_locked
           )
           VALUES (
             ?, ?, ?, ?, ?,
             CASE WHEN ? != '' AND EXISTS (SELECT 1 FROM players AS r WHERE r.referral_code = ? AND r.eth_address != ?)
                  THEN ? ELSE NULL END,
             CASE WHEN ? != '' AND EXISTS (SELECT 1 FROM players AS r WHERE r.referral_code = ? AND r.eth_address != ?)
                  THEN 1 ELSE 0 END
           )
           ON CONFLICT(eth_address) DO UPDATE SET
             discord_id = CASE WHEN ? = 1 THEN excluded.discord_id ELSE players.discord_id END,
             discord_name = CASE WHEN ? = 1 THEN excluded.discord_name ELSE players.discord_name END,
             discord_avatar = CASE WHEN ? = 1 THEN excluded.discord_avatar ELSE players.discord_avatar END,
             referrer_code = CASE
               WHEN COALESCE(players.referral_locked, 0) = 0
                AND excluded.referrer_code IS NOT NULL
                AND UPPER(COALESCE(players.referral_code, '')) != excluded.referrer_code
               THEN excluded.referrer_code
               ELSE players.referrer_code
             END,
             referral_locked = CASE
               WHEN COALESCE(players.referral_locked, 0) = 0
                AND excluded.referrer_code IS NOT NULL
                AND UPPER(COALESCE(players.referral_code, '')) != excluded.referrer_code
               THEN 1
               ELSE players.referral_locked
             END,
             updated_at = CASE
               WHEN ? = 1
                 OR (COALESCE(players.referral_locked, 0) = 0
                     AND excluded.referrer_code IS NOT NULL
                     AND UPPER(COALESCE(players.referral_code, '')) != excluded.referrer_code)
               THEN datetime('now')
               ELSE players.updated_at
             END
           RETURNING *`,
        ).bind(
          address, ownCode, discordId, discordName, discordAvatar,
          code, code, address, code,
          code, code, address,
          hasUser, hasUser, hasUser, hasUser,
        ).first();
      return serializePlayer(row);
    } catch (error) {
      // Only a clash on the random code is worth another draw. ON CONFLICT already absorbs a
      // repeated address, so anything else is a real fault and has to surface as itself.
      if (!isReferralCodeCollision(error)) throw error;
    }
  }
  throw new Error('Failed to generate unique referral code');
}

/** SQLite names the column in the message; D1 only adds a prefix and a suffix around it. */
function isReferralCodeCollision(error) {
  return /UNIQUE constraint failed: players\.referral_code\b/.test(String(error?.message));
}

export async function setPlayerNonce(db, address, nonce) {
  await db.prepare("UPDATE players SET nonce = ?, updated_at = datetime('now') WHERE eth_address = ?")
    .bind(nonce, address).run();
}

export async function clearPlayerNonce(db, address) {
  await db.prepare("UPDATE players SET nonce = NULL, updated_at = datetime('now') WHERE eth_address = ?")
    .bind(address).run();
}

export async function updatePlayerDiscord(db, address, user) {
  await db.prepare(
    `UPDATE players
        SET discord_id = ?, discord_name = ?, discord_avatar = ?, updated_at = datetime('now')
      WHERE eth_address = ?`,
  ).bind(String(user.id), String(user.username ?? ''), String(user.avatarUrl ?? ''), address).run();
}

/**
 * ⛔ `referral_locked` is why this is not a plain UPDATE: a referrer is set ONCE. The original
 * refused to move a locked referrer and refused self-referral; both are preserved.
 */
export async function setReferrerCode(db, address, referrerCode) {
  const player = await getPlayerByAddress(db, address);
  if (!player || player.referral_locked) return;
  const code = String(referrerCode || '').trim().toUpperCase();
  if (!code || code === String(player.referral_code || '').toUpperCase()) return;
  const referrer = await db.prepare('SELECT eth_address FROM players WHERE referral_code = ?').bind(code).first();
  if (!referrer || referrer.eth_address === address) return;
  await db.prepare(
    "UPDATE players SET referrer_code = ?, referral_locked = 1, updated_at = datetime('now') WHERE eth_address = ?",
  ).bind(code, address).run();
}

// The json_each batch query below needs idx_players_linked_lower_eth (db/migrations/d1/0002):
// without it, it is some 20x slower than the query it replaced, and nothing applies migrations
// automatically. A "yes" holds for the life of the isolate. A "no", or a check that failed, is
// asked again after a short while, so applying the migration takes effect without a redeploy.
// Only the answer is cached: a Worker may not await another request's pending I/O.
const PROFILE_INDEX_RECHECK_MS = 60_000;
let profileIndexSeen = false;
let profileIndexRecheckAt = 0;

async function hasProfileIndex(db) {
  if (profileIndexSeen) return true;
  if (Date.now() < profileIndexRecheckAt) return false;
  try {
    profileIndexSeen = Boolean(await db.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_players_linked_lower_eth'",
    ).first());
  } catch {
    // Unknown counts as absent: the previous query is correct on either schema.
  }
  if (!profileIndexSeen) profileIndexRecheckAt = Date.now() + PROFILE_INDEX_RECHECK_MS;
  return profileIndexSeen;
}

export async function getProfilesByAddresses(db, addresses) {
  const list = [...new Set((Array.isArray(addresses) ? addresses : [])
    .map((address) => String(address || '').toLowerCase())
    .filter(Boolean))];
  if (list.length === 0) return [];
  if (await hasProfileIndex(db)) {
    // Single D1 round-trip with 1 bound JSON parameter, backed by idx_players_linked_lower_eth
    // (partial covering index on LOWER(eth_address)) so 500 addresses execute as O(log N) index
    // seeks with zero full-table scans and without hitting D1's bound-parameter cap.
    // ORDER BY repeats the chunked query's row order (chunk of 80, then row): the client keys by
    // lowercase address, so with one address stored in two cases the order picks the name.
    try {
      const rows = await db.prepare(
        `SELECT p.eth_address, p.discord_name, p.discord_avatar
           FROM json_each(?) AS j
           JOIN players AS p
             ON LOWER(p.eth_address) = j.value
          WHERE p.discord_id IS NOT NULL AND p.discord_id != ''
          ORDER BY j.key / 80, p.id`,
      ).bind(JSON.stringify(list)).all();
      return (rows.results ?? []).map((row) => ({
        address: row.eth_address,
        discord_name: row.discord_name,
        discord_avatar: row.discord_avatar,
      }));
    } catch (error) {
      if (!/json_each/i.test(String(error?.message || error))) throw error;
    }
  }
  const out = [];
  for (let i = 0; i < list.length; i += 80) {
    const chunk = list.slice(i, i + 80);
    const rows = await db.prepare(
      `SELECT eth_address, discord_name, discord_avatar
         FROM players
        WHERE LOWER(eth_address) IN (${chunk.map(() => '?').join(',')})
          AND discord_id IS NOT NULL AND discord_id != ''`,
    ).bind(...chunk).all();
    for (const row of rows.results ?? []) {
      out.push({ address: row.eth_address, discord_name: row.discord_name, discord_avatar: row.discord_avatar });
    }
  }
  return out;
}
