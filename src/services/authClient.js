const localApiHint = ' Restart `npm run dev` to start both local servers. If you run them separately, start `npm run dev:auth` too. Configure SMTP, Redis, and JWT values in `.env.local`.';

export async function authRequest(operation, options = {}) {
  let response;
  try {
    response = await fetch(`/api/auth?operation=${encodeURIComponent(operation)}`, {
      credentials: 'same-origin',
      cache: 'no-store',
      ...options,
    });
  } catch {
    throw new Error(`Could not reach the sign-in service.${localApiHint}`);
  }

  const body = await response.text();
  let data = null;
  try { data = body ? JSON.parse(body) : null; } catch { /* Report the HTTP response below. */ }

  if (!data || typeof data !== 'object') {
    const status = `${response.status} ${response.statusText}`.trim();
    throw new Error(`The sign-in service returned an unreadable response (${status}).${localApiHint}`);
  }
  if (!response.ok) throw new Error(data.error || `Sign-in failed (${response.status}).`);
  return data;
}
