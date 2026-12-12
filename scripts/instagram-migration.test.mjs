import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { isIP } from 'node:net';

const migrationPath = fileURLToPath(
  new URL('../supabase/migrations/202612010001_create_instagram_reel_automation.sql', import.meta.url),
);
const migration = await readFile(migrationPath, 'utf8');
let passed = 0;

function test(name, run) {
  try {
    run();
    passed += 1;
    process.stdout.write(`PASS ${name}\n`);
  } catch (error) {
    process.stderr.write(`FAIL ${name}\n${error.stack ?? error}\n`);
    process.exitCode = 1;
  }
}

// Reference behavior for the PostgreSQL validator. The SQL integration cases
// live in supabase/tests/instagram_resource_url.test.sql and exercise the DB
// function itself when a disposable Supabase/PostgreSQL database is available.
function isValidResourceUrl(value) {
  if (!value || /[\s\u0000-\u001f\u007f]/u.test(value) || !/^https?:\/\//iu.test(value)) {
    return false;
  }

  const withoutValidEscapes = value.replace(/%[0-9a-f]{2}/giu, '');
  if (withoutValidEscapes.includes('%')) return false;

  const match = value.match(/^https?:\/\/([^/?#]+)([/?#][^\s]*)?$/iu);
  if (!match) return false;
  const [, authority, tail] = match;
  if (authority.includes('@')) return false;

  let portText = null;
  if (authority.startsWith('[')) {
    const ipv6 = authority.match(/^\[([0-9a-f:.]+)\](?::([0-9]{1,5}))?$/iu);
    if (!ipv6 || isIP(ipv6[1]) !== 6) return false;
    portText = ipv6[2] ?? null;
  } else {
    const hostPort = authority.match(/^([^:]+):([0-9]{1,5})$/u);
    const host = hostPort ? hostPort[1] : authority;
    portText = hostPort?.[2] ?? null;

    if (authority.includes(':') && !hostPort) return false;
    if (host.length > 253) return false;

    const normalizedHost = host.endsWith('.') ? host.slice(0, -1) : host;
    if (!normalizedHost) return false;
    const labels = normalizedHost.split('.');
    if (labels.some((label) => (
      label.length === 0
      || label.length > 63
      || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/iu.test(label)
    ))) return false;

    if (/^[0-9]+(?:\.[0-9]+){3}$/u.test(normalizedHost)) {
      const octets = normalizedHost.split('.');
      if (octets.some((octet) => (
        octet.length > 3
        || (octet.length > 1 && octet.startsWith('0'))
        || Number(octet) > 255
      ))) return false;
    }
  }

  if (portText !== null && (Number(portText) < 1 || Number(portText) > 65535)) {
    return false;
  }

  if (tail !== undefined) {
    if (/[^A-Za-z0-9._~!$&'()*+,;=:/?@#%-]/u.test(tail)) return false;
    if (/#.*#/u.test(tail)) return false;
  }

  return true;
}

test('migration defines one bounded URL validator and enforces trimmed storage', () => {
  const definitions = migration.match(
    /CREATE OR REPLACE FUNCTION public\.is_valid_instagram_resource_url\(p_url text\)/g,
  ) ?? [];
  assert.equal(definitions.length, 1);
  assert.match(migration, /char_length\(v_host\) > 253/);
  assert.match(migration, /char_length\(v_label\) > 63/);
  assert.match(migration, /resource_url = btrim\(resource_url\)/);
  assert.match(migration, /public\.is_valid_instagram_resource_url\(resource_url\)/);
});

test('migration keeps Instagram isolation, Reel uniqueness, approval and worker guards', () => {
  for (const table of [
    'instagram_account_credentials',
    'instagram_reels',
    'instagram_reel_automations',
    'instagram_comment_events',
  ]) {
    assert.match(migration, new RegExp(`CREATE TABLE public\\.${table}\\s*\\(`));
  }
  assert.match(migration, /UNIQUE \(social_account_id, instagram_media_id\)/);
  assert.match(migration, /reel_id uuid NOT NULL UNIQUE/);
  assert.match(migration, /enabled boolean NOT NULL DEFAULT false/);
  assert.match(migration, /approval_status = 'approved'/);
  assert.match(migration, /e\.claim_token = p_claim_token/);
  assert.match(migration, /e\.lease_expires_at > pg_catalog\.clock_timestamp\(\)/);
  assert.match(
    migration,
    /AND EXISTS \(\s*SELECT 1 FROM public\.social_accounts AS sa\s*WHERE sa\.id = e\.social_account_id\s*AND sa\.provider = 'instagram'\s*AND sa\.enabled = true\s*\)/,
  );
  assert.match(migration, /REVOKE ALL ON public\.instagram_comment_events[\s\S]*?FROM PUBLIC, anon, authenticated, service_role/);
});

test('URL validator accepts ordinary HTTP(S), reserved characters, escapes, ports and valid hostname limits', () => {
  const maxHost = `${'a'.repeat(63)}.${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(61)}`;
  const valid = [
    'https://example.com',
    'http://localhost:3000/a/b?x=1&y=two#section',
    "https://example.com/a!$&'()*+,;=:@?q=/?:@&x=1#frag?part",
    'https://example.com/a%20b?q=%2F',
    'https://[2001:db8::1]:8443/resource',
    `https://${maxHost}/ok`,
    `https://${'z'.repeat(63)}.example/ok`,
  ];
  for (const value of valid) assert.equal(isValidResourceUrl(value), true, value);
});

test('URL validator rejects overlong hostnames, labels and malformed URL parts', () => {
  const host254 = `${'a'.repeat(63)}.${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(62)}`;
  const invalid = [
    `https://${host254}/too-long`,
    `https://${'z'.repeat(64)}.example/label-too-long`,
    'https://bad_host.example/',
    'https://-bad.example/',
    'https://example..com/',
    'https://999.1.1.1/',
    'https://example.com:65536/',
    'https://example.com:0/',
    'https://user@example.com/',
    'https://example.com/a<b',
    'https://example.com/a>b',
    'https://example.com/{item}',
    'https://example.com/a|b',
    'https://example.com/a\\b',
    'https://example.com/%2',
    'https://example.com/%GG',
    'https://example.com/a#one#two',
    'ftp://example.com/file',
    'https://bad host.example/',
  ];
  for (const value of invalid) assert.equal(isValidResourceUrl(value), false, value);
});

if (process.exitCode !== 1) {
  process.stdout.write(`${passed} focused migration/URL checks passed.\n`);
}
