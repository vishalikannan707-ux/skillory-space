import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { createHmac } from 'node:crypto';
import {
  createInstagramOAuthNonce,
  decryptInstagramTokenBundle,
  encryptInstagramTokenBundle,
  getActiveInstagramKeyVersion,
  hashInstagramOAuthState,
  isInstagramKeyVersionAvailable,
} from '../src/lib/instagram/crypto.ts';
import {
  buildInstagramAuthorizationUrl,
  exchangeInstagramAuthorizationCode,
  INSTAGRAM_LOGIN_SCOPES,
} from '../src/lib/instagram/oauth.ts';
import { verifyInstagramDeauthorizationRequest } from '../src/lib/instagram/signed-request.ts';
import {
  readInstagramSignedRequest,
} from '../src/lib/instagram/deauthorization-body.ts';

const migrationPath = fileURLToPath(
  new URL('../supabase/migrations/202612010002_instagram_oauth_credentials_support.sql', import.meta.url),
);

test('OAuth state uses an unpredictable nonce and stores only its SHA-256 digest', () => {
  const nonce = createInstagramOAuthNonce();
  assert.match(nonce, /^[A-Za-z0-9_-]{43}$/);
  assert.match(hashInstagramOAuthState(nonce), /^[a-f0-9]{64}$/);
  assert.notEqual(hashInstagramOAuthState(nonce), nonce);
  assert.notEqual(hashInstagramOAuthState(createInstagramOAuthNonce()), hashInstagramOAuthState(nonce));
});

test('credential bundle encrypts and decrypts with AES-GCM and account-bound AAD', () => {
  const previous = process.env.INSTAGRAM_TOKEN_ENCRYPTION_KEY_V1;
  process.env.INSTAGRAM_TOKEN_ENCRYPTION_KEY_V1 = Buffer.alloc(32, 9).toString('base64');
  try {
    assert.equal(getActiveInstagramKeyVersion(), 'v1');
    const accountId = 'account-uuid';
    const bundle = { access_token: 'private-token', user_id: '123', expires_at: '2030-01-01T00:00:00.000Z' };
    const encrypted = encryptInstagramTokenBundle(bundle, accountId);
    assert.equal(encrypted.includes('private-token'), false);
    assert.deepEqual(decryptInstagramTokenBundle(encrypted, accountId, 'v1'), bundle);
    assert.throws(() => decryptInstagramTokenBundle(encrypted, 'different-account', 'v1'), {
      name: 'InstagramCredentialFormatError',
    });

    const envelope = JSON.parse(encrypted);
    envelope.ciphertext = `${envelope.ciphertext[0] === 'A' ? 'B' : 'A'}${envelope.ciphertext.slice(1)}`;
    assert.throws(() => decryptInstagramTokenBundle(JSON.stringify(envelope), accountId, 'v1'), {
      name: 'InstagramCredentialFormatError',
    });
    assert.equal(isInstagramKeyVersionAvailable('v9'), false);
    assert.throws(() => decryptInstagramTokenBundle(encrypted, accountId, 'v9'), {
      name: 'InstagramCredentialKeyError',
    });
  } finally {
    if (previous === undefined) delete process.env.INSTAGRAM_TOKEN_ENCRYPTION_KEY_V1;
    else process.env.INSTAGRAM_TOKEN_ENCRYPTION_KEY_V1 = previous;
  }
});

test('authorization URL uses the Instagram Login host, callback, scope set, and state', () => {
  const url = new URL(buildInstagramAuthorizationUrl(
    'placeholder-client-id',
    'https://skillory.example/api/social/instagram/callback',
    'random-state-value',
  ));
  assert.equal(url.origin, 'https://www.instagram.com');
  assert.equal(url.pathname, '/oauth/authorize');
  assert.equal(url.searchParams.get('client_id'), 'placeholder-client-id');
  assert.equal(url.searchParams.get('response_type'), 'code');
  assert.equal(url.searchParams.get('redirect_uri'), 'https://skillory.example/api/social/instagram/callback');
  assert.equal(url.searchParams.get('state'), 'random-state-value');
  assert.deepEqual(url.searchParams.get('scope')?.split(','), [...INSTAGRAM_LOGIN_SCOPES]);
});

test('OAuth code exchange uses mocked provider responses and validates the returned account', async () => {
  const env = {
    META_APP_ID: process.env.META_APP_ID,
    META_APP_SECRET: process.env.META_APP_SECRET,
    META_GRAPH_API_VERSION: process.env.META_GRAPH_API_VERSION,
    INSTAGRAM_OAUTH_REDIRECT_URI: process.env.INSTAGRAM_OAUTH_REDIRECT_URI,
  };
  process.env.META_APP_ID = 'placeholder-app-id';
  process.env.META_APP_SECRET = 'placeholder-app-secret';
  process.env.META_GRAPH_API_VERSION = 'v22.0';
  process.env.INSTAGRAM_OAUTH_REDIRECT_URI = 'https://skillory.example/api/social/instagram/callback';
  try {
    const requests = [];
    const responses = [
      Response.json({ data: [{ access_token: 'short-token', user_id: '123', permissions: 'instagram_business_basic' }] }),
      Response.json({ access_token: 'long-token', token_type: 'bearer', expires_in: 5_000 }),
      Response.json({ user_id: '123', username: 'skillory' }),
    ];
    const result = await exchangeInstagramAuthorizationCode('one-time-code', async (input, init) => {
      requests.push({ url: String(input), init });
      return responses.shift();
    });

    assert.deepEqual(requests.map(({ url }) => new URL(url).host), [
      'api.instagram.com', 'graph.instagram.com', 'graph.instagram.com',
    ]);
    assert.equal(new URL(requests[0].url).pathname, '/oauth/access_token');
    assert.equal(requests[0].init.method, 'POST');
    assert.equal(new URL(requests[1].url).pathname, '/access_token');
    assert.equal(new URL(requests[1].url).searchParams.get('grant_type'), 'ig_exchange_token');
    assert.equal(requests[1].init.redirect, 'error');
    assert.equal(requests[2].init.redirect, 'error');
    assert.equal(new URL(requests[2].url).pathname, '/me');
    assert.equal(new URL(requests[2].url).searchParams.get('fields'), 'user_id,username');
    assert.equal(result.access_token, 'long-token');
    assert.equal(result.user_id, '123');
    assert.equal(result.username, 'skillory');
    assert.equal(result.token_type, 'bearer');

    await assert.rejects(
      exchangeInstagramAuthorizationCode('one-time-code', async () => { throw new Error('offline'); }),
      { safeCode: 'instagram_provider_unavailable' },
    );
  } finally {
    for (const [name, value] of Object.entries(env)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test('OAuth provider redirects are rejected without following secret-bearing requests', async () => {
  const env = {
    META_APP_ID: process.env.META_APP_ID,
    META_APP_SECRET: process.env.META_APP_SECRET,
    META_GRAPH_API_VERSION: process.env.META_GRAPH_API_VERSION,
    INSTAGRAM_OAUTH_REDIRECT_URI: process.env.INSTAGRAM_OAUTH_REDIRECT_URI,
  };
  process.env.META_APP_ID = 'placeholder-app-id';
  process.env.META_APP_SECRET = 'placeholder-app-secret';
  process.env.META_GRAPH_API_VERSION = 'v22.0';
  process.env.INSTAGRAM_OAUTH_REDIRECT_URI = 'https://skillory.example/api/social/instagram/callback';
  try {
    let captured;
    await assert.rejects(exchangeInstagramAuthorizationCode('one-time-code', async (url, init) => {
      captured = { url: String(url), init };
      assert.equal(init.redirect, 'error');
      return Response.redirect('https://redirect-target.example/', 302);
    }), { safeCode: 'instagram_provider_unavailable' });
    assert.equal(captured.init.redirect, 'error');
    assert.equal(new URL(captured.url).host, 'api.instagram.com');
  } finally {
    for (const [name, value] of Object.entries(env)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

async function withOAuthEnv(run) {
  const names = ['META_APP_ID', 'META_APP_SECRET', 'META_GRAPH_API_VERSION', 'INSTAGRAM_OAUTH_REDIRECT_URI'];
  const saved = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  process.env.META_APP_ID = 'placeholder-app-id';
  process.env.META_APP_SECRET = 'placeholder-app-secret';
  process.env.META_GRAPH_API_VERSION = 'v22.0';
  process.env.INSTAGRAM_OAUTH_REDIRECT_URI = 'https://skillory.example/api/social/instagram/callback';
  try {
    return await run();
  } finally {
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
}

test('profile retrieval trims the username and reads user_id,username from graph.instagram.com', async () => {
  await withOAuthEnv(async () => {
    const responses = [
      Response.json({ data: [{ access_token: 'short-token', user_id: '42' }] }),
      Response.json({ access_token: 'long-token', expires_in: 4_000 }),
      Response.json({ user_id: '42', username: '  the.skillory_space  ' }),
    ];
    let profileUrl;
    const result = await exchangeInstagramAuthorizationCode('one-time-code', async (input) => {
      const url = new URL(String(input));
      if (url.pathname === '/me') profileUrl = url;
      return responses.shift();
    });
    assert.equal(result.username, 'the.skillory_space');
    assert.equal(result.user_id, '42');
    assert.equal(profileUrl.host, 'graph.instagram.com');
    assert.equal(profileUrl.searchParams.get('fields'), 'user_id,username');
  });
});

test('token exchange surfaces provider errors as a safe authorization failure', async () => {
  await withOAuthEnv(async () => {
    await assert.rejects(
      exchangeInstagramAuthorizationCode('one-time-code', async () => Response.json(
        { error_type: 'OAuthException', code: 400, error_message: 'Matching code was not found or was already used' },
        { status: 400 },
      )),
      { safeCode: 'instagram_authorization_failed' },
    );

    await assert.rejects(
      exchangeInstagramAuthorizationCode('one-time-code', async () => Response.json({ data: [] })),
      { safeCode: 'instagram_authorization_failed' },
    );
  });
});

test('account validation fails when the profile user ID disagrees with the token user ID', async () => {
  await withOAuthEnv(async () => {
    const responses = [
      Response.json({ data: [{ access_token: 'short-token', user_id: '123' }] }),
      Response.json({ access_token: 'long-token', expires_in: 4_000 }),
      Response.json({ user_id: '999', username: 'skillory' }),
    ];
    await assert.rejects(
      exchangeInstagramAuthorizationCode('one-time-code', async () => responses.shift()),
      { safeCode: 'instagram_account_validation_failed' },
    );
  });
});

test('account validation fails when the profile username is missing', async () => {
  await withOAuthEnv(async () => {
    const responses = [
      Response.json({ data: [{ access_token: 'short-token', user_id: '123' }] }),
      Response.json({ access_token: 'long-token', expires_in: 4_000 }),
      Response.json({ user_id: '123', username: '   ' }),
    ];
    await assert.rejects(
      exchangeInstagramAuthorizationCode('one-time-code', async () => responses.shift()),
      { safeCode: 'instagram_account_validation_failed' },
    );
  });
});

test('deauthorization request reader rejects oversized chunked bodies without Content-Length', async () => {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('signed_request=' + 'x'.repeat(70)));
      controller.close();
    },
  });
  const request = new Request('https://skillory.example/api/social/instagram/deauthorize', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: stream,
    // A streaming request has no Content-Length here.
    duplex: 'half',
  });
  assert.equal(request.headers.has('content-length'), false);
  await assert.rejects(readInstagramSignedRequest(request, 32), {
    name: 'InstagramDeauthorizationBodyError',
    code: 'body_too_large',
  });
});

test('deauthorization request reader accepts one bounded form field and rejects duplicate fields', async () => {
  const makeRequest = (body) => new Request('https://skillory.example/api/social/instagram/deauthorize', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
  });
  assert.equal(await readInstagramSignedRequest(makeRequest('signed_request=abc.def')), 'abc.def');
  await assert.rejects(readInstagramSignedRequest(makeRequest('signed_request=abc.def&signed_request=ghi.jkl')), {
    name: 'InstagramDeauthorizationBodyError',
    code: 'invalid_body',
  });
});

test('deauthorization signed request is authenticated before exposing the account ID', () => {
  const secret = 'test-only-secret';
  const payload = Buffer.from(JSON.stringify({ algorithm: 'HMAC-SHA256', user_id: '12345', issued_at: 1_798_000_000 })).toString('base64url');
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  assert.equal(verifyInstagramDeauthorizationRequest(`${signature}.${payload}`, secret), '12345');
  assert.equal(verifyInstagramDeauthorizationRequest(`${signature}.${payload}`, 'wrong-secret'), null);
  assert.equal(verifyInstagramDeauthorizationRequest(`${signature}.${Buffer.from('{"user_id":"12345"}').toString('base64url')}`, secret), null);
});

test('additive migration stores hashed one-use state and adds credential status metadata', async () => {
  const sql = await readFile(migrationPath, 'utf8');
  assert.match(sql, /CREATE TABLE public\.instagram_oauth_states/);
  assert.match(sql, /nonce_hash text PRIMARY KEY[\s\S]*initiating_admin_user_id uuid NOT NULL[\s\S]*expires_at timestamptz NOT NULL[\s\S]*consumed_at timestamptz/);
  assert.match(sql, /ALTER TABLE public\.instagram_account_credentials[\s\S]*connection_status[\s\S]*requested_scopes[\s\S]*token_ciphertext DROP NOT NULL/);
  assert.doesNotMatch(sql, /ALTER TABLE public\.social_accounts|DROP TABLE|instagram_reel_automations/);
});

test('callback consumes a matching unexpired state row and completes connection via one database RPC', async () => {
  const route = await readFile(fileURLToPath(new URL('../src/app/api/social/instagram/callback/route.ts', import.meta.url)), 'utf8');
  assert.match(route, /\.update\(\{ consumed_at: consumedAt \}\)/);
  assert.match(route, /\.eq\("initiating_admin_user_id", user\.id\)/);
  assert.match(route, /\.is\("consumed_at", null\)/);
  assert.match(route, /\.gt\("expires_at", consumedAt\)/);
  assert.ok(route.indexOf('const { data: consumed') < route.indexOf('exchangeInstagramAuthorizationCode(code)'));
  assert.match(route, /complete_instagram_account_connection/);
  assert.doesNotMatch(route, /\.from\("social_accounts"\)\s*\.upsert|\.from\("instagram_account_credentials"\)\s*\.upsert/);
});

test('disconnect and deauthorization routes delegate state changes to atomic RPCs', async () => {
  const disconnect = await readFile(fileURLToPath(new URL('../src/app/api/social/instagram/disconnect/route.ts', import.meta.url)), 'utf8');
  const deauthorize = await readFile(fileURLToPath(new URL('../src/app/api/social/instagram/deauthorize/route.ts', import.meta.url)), 'utf8');
  assert.match(disconnect, /disconnect_instagram_account/);
  assert.doesNotMatch(disconnect, /\.from\("social_accounts"\)\s*\.update|\.from\("instagram_account_credentials"\)\s*\.update/);
  assert.match(deauthorize, /process_instagram_deauthorization/);
  assert.match(deauthorize, /readInstagramSignedRequest/);
});

test('additive security migration gates claims on a connected, unexpired Instagram credential', async () => {
  const sql = await readFile(fileURLToPath(new URL('../supabase/migrations/202612010003_instagram_oauth_atomic_security.sql', import.meta.url)), 'utf8');
  assert.match(sql, /CREATE TABLE public\.instagram_connection_transitions/);
  assert.match(sql, /CREATE TABLE public\.instagram_deauthorization_receipts/);
  assert.match(sql, /connection_status = 'connected'[\s\S]*token_ciphertext IS NOT NULL[\s\S]*token_expires_at > pg_catalog\.clock_timestamp\(\)/);
  assert.match(sql, /FOR SHARE OF sa, c/);
  assert.match(sql, /p\.oid = pg_catalog\.to_regprocedure/);
  assert.match(sql, /prevent_direct_instagram_connection_state_changes/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.process_instagram_deauthorization[\s\S]*TO service_role/);
  assert.match(sql, /v_state_created_at <= v_guard\.last_transition_at THEN RETURN false/);
});
