import type {
  ExportedHandler,
  Fetcher,
  Response as CfResponse,
} from '@cloudflare/workers-types';

interface Env {
  ASSETS: Fetcher;
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  CONTACT_TO_EMAIL?: string;
  CONTACT_FROM_EMAIL?: string;
}

interface ContactPayload {
  name?: string;
  email?: string;
  topic?: string;
  message?: string;
  company_website?: string;
  turnstileToken?: string;
}

const ALLOWED_ORIGINS = [
  'https://izumidigital.pt',
  'https://www.izumidigital.pt',
  'http://localhost:4321',
  'http://127.0.0.1:4321',
];

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  // Allow Cloudflare Workers & Pages preview subdomains
  return /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(workers|pages)\.dev$/i.test(origin);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function jsonResponse(body: Record<string, unknown>, status = 200): CfResponse {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    },
  }) as unknown as CfResponse;
}

async function handleContactPost(
  request: Parameters<NonNullable<ExportedHandler<Env>['fetch']>>[0],
  env: Env
): Promise<CfResponse> {
  const origin = request.headers.get('Origin');
  if (!isAllowedOrigin(origin)) {
    return jsonResponse({ ok: false, error: 'Forbidden origin.' }, 403);
  }

  const contentType = request.headers.get('Content-Type') ?? '';
  if (!contentType.includes('application/json')) {
    return jsonResponse({ ok: false, error: 'Unsupported content type.' }, 415);
  }

  let body: ContactPayload;
  try {
    body = (await request.json()) as ContactPayload;
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400);
  }

  // Honeypot trap: silently accept without sending mail
  if (typeof body.company_website === 'string' && body.company_website.trim() !== '') {
    return jsonResponse({ ok: true }, 200);
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const topic =
    typeof body.topic === 'string' && body.topic.trim()
      ? body.topic.trim().slice(0, 80)
      : 'General hello';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const turnstileToken =
    typeof body.turnstileToken === 'string' ? body.turnstileToken.trim() : '';

  if (name.length < 2 || name.length > 100) {
    return jsonResponse({ ok: false, error: 'Please provide a valid name.' }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return jsonResponse({ ok: false, error: 'Please provide a valid email address.' }, 400);
  }
  if (message.length < 10 || message.length > 3000) {
    return jsonResponse(
      { ok: false, error: 'Message must be between 10 and 3000 characters.' },
      400
    );
  }

  // Verify Cloudflare Turnstile token
  if (!env.TURNSTILE_SECRET_KEY) {
    return jsonResponse(
      { ok: false, error: 'Contact form is not configured yet (Turnstile secret missing).' },
      503
    );
  }
  if (!turnstileToken) {
    return jsonResponse(
      { ok: false, error: 'Human verification token is missing.' },
      400
    );
  }

  const verifyForm = new FormData();
  verifyForm.append('secret', env.TURNSTILE_SECRET_KEY);
  verifyForm.append('response', turnstileToken);
  const clientIp = request.headers.get('CF-Connecting-IP');
  if (clientIp) {
    verifyForm.append('remoteip', clientIp);
  }

  const verifyRes = await fetch(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    {
      method: 'POST',
      body: verifyForm,
    }
  );

  const verifyData = (await verifyRes.json().catch(() => ({}))) as {
    success?: boolean;
  };
  if (!verifyRes.ok || !verifyData.success) {
    return jsonResponse(
      { ok: false, error: 'Verification failed. Please refresh and try again.' },
      400
    );
  }

  // Deliver email via Resend
  if (!env.RESEND_API_KEY) {
    return jsonResponse(
      { ok: false, error: 'Email delivery is not configured yet.' },
      503
    );
  }

  const toEmail = env.CONTACT_TO_EMAIL || 'alex@izumidigital.pt';
  const fromEmail =
    env.CONTACT_FROM_EMAIL || 'Izumi Digital Contact <contact@izumidigital.pt>';

  const plainText = [
    'New contact message from izumidigital.pt',
    '',
    `Name: ${name}`,
    `Email: ${email}`,
    `Topic: ${topic}`,
    '',
    'Message:',
    message,
  ].join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #11161c;">
      <h2 style="margin: 0 0 12px;">New message from izumidigital.pt</h2>
      <p style="margin: 0 0 6px;"><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p style="margin: 0 0 6px;"><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p style="margin: 0 0 16px;"><strong>Topic:</strong> ${escapeHtml(topic)}</p>
      <div style="padding: 14px 16px; background: #f3f3ef; border-radius: 8px; white-space: pre-wrap;">${escapeHtml(message)}</div>
    </div>
  `;

  const resendRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      reply_to: email,
      subject: `[Izumi Digital] ${topic} — ${name}`,
      text: plainText,
      html,
    }),
  });

  if (!resendRes.ok) {
    const errBody = await resendRes.text().catch(() => '');
    console.error('Resend API delivery failed:', resendRes.status, errBody);
    return jsonResponse(
      { ok: false, error: 'Unable to deliver your message right now. Please try again later.' },
      502
    );
  }

  return jsonResponse({ ok: true }, 200);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/contact' || url.pathname === '/api/contact/') {
      if (request.method !== 'POST') {
        return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
      }
      return handleContactPost(request, env);
    }

    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ ok: false, error: 'Not found.' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
