-- Run after the Instagram migration against a disposable PostgreSQL 17/Supabase DB.
-- This block performs assertions only and writes no rows.
DO $$
DECLARE
  v_max_host text := repeat('a', 63) || '.' || repeat('b', 63) || '.'
    || repeat('c', 63) || '.' || repeat('d', 61);
  v_oversized_host text := repeat('a', 63) || '.' || repeat('b', 63) || '.'
    || repeat('c', 63) || '.' || repeat('d', 62);
  v_url text;
BEGIN
  IF char_length(v_max_host) <> 253
     OR NOT public.is_valid_instagram_resource_url('https://' || v_max_host || '/ok') THEN
    RAISE EXCEPTION '253-character hostname should be accepted';
  END IF;

  IF public.is_valid_instagram_resource_url('https://' || v_oversized_host || '/no') THEN
    RAISE EXCEPTION '254-character hostname should be rejected';
  END IF;

  IF NOT public.is_valid_instagram_resource_url(
    'https://' || repeat('z', 63) || '.example/path?x=one&y=two#frag'
  ) THEN
    RAISE EXCEPTION '63-character label and ordinary URL should be accepted';
  END IF;

  IF public.is_valid_instagram_resource_url(
    'https://' || repeat('z', 64) || '.example/path'
  ) THEN
    RAISE EXCEPTION '64-character hostname label should be rejected';
  END IF;

  FOREACH v_url IN ARRAY ARRAY[
    'https://example.com/a!$&''()*+,;=:@?q=/?:@&x=1#frag?part',
    'http://localhost:3000/a/b?x=1&y=two#section',
    'https://example.com/a%20b?q=%2F',
    'https://[2001:db8::1]:8443/resource'
  ] LOOP
    IF NOT public.is_valid_instagram_resource_url(v_url) THEN
      RAISE EXCEPTION 'Expected valid URL to pass: %', v_url;
    END IF;
  END LOOP;

  FOREACH v_url IN ARRAY ARRAY[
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
    'https://bad host.example/'
  ] LOOP
    IF public.is_valid_instagram_resource_url(v_url) THEN
      RAISE EXCEPTION 'Expected invalid URL to fail: %', v_url;
    END IF;
  END LOOP;
END;
$$;
