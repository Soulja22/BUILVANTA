const INTEREST_OPTIONS = new Set([
  'Personal growth and confidence',
  'Leadership and communication',
  'Entrepreneurship and financial literacy',
  'Digital skills, technology, and AI',
  'Meeting mentors and building meaningful connections',
  'Finding ways to contribute to my community',
  'Other'
]);

const text = (value, maxLength) => typeof value === 'string' ? value.trim().slice(0, maxLength) : '';

function respond(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

module.exports = async function submitInterest(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return respond(res, 405, { ok: false, error: 'Method not allowed.' });
  }

  const origin = req.headers.origin;
  const host = req.headers.host;
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        return respond(res, 403, { ok: false, error: 'Request origin is not allowed.' });
      }
    } catch {
      return respond(res, 403, { ok: false, error: 'Request origin is not allowed.' });
    }
  }

  const contentType = req.headers['content-type'] || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return respond(res, 415, { ok: false, error: 'Send the form as JSON.' });
  }

  let data = req.body;
  if (typeof data === 'string') {
    if (Buffer.byteLength(data, 'utf8') > 16_384) {
      return respond(res, 413, { ok: false, error: 'Submission is too large.' });
    }
    try {
      data = JSON.parse(data);
    } catch {
      return respond(res, 400, { ok: false, error: 'Invalid form submission.' });
    }
  } else {
    let serialized;
    try {
      serialized = JSON.stringify(data ?? {});
    } catch {
      return respond(res, 400, { ok: false, error: 'Invalid form submission.' });
    }
    if (Buffer.byteLength(serialized, 'utf8') > 16_384) {
      return respond(res, 413, { ok: false, error: 'Submission is too large.' });
    }
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return respond(res, 400, { ok: false, error: 'Invalid form submission.' });
  }

  const fullName = text(data.fullName, 120);
  const phone = text(data.phone, 40);
  const email = text(data.email, 254);
  const age = Number(data.age);
  const location = text(data.location, 160);
  const otherInterest = text(data.otherInterest, 600);
  const interests = Array.isArray(data.interest)
    ? [...new Set(data.interest.filter((item) => typeof item === 'string'))]
    : typeof data.interest === 'string' ? [data.interest] : [];
  const phoneDigits = phone.replace(/\D/g, '').length;

  if (fullName.length < 2 || phoneDigits < 7 || phoneDigits > 18 || !/^[+\d().\-\s]+$/.test(phone)) {
    return respond(res, 400, { ok: false, error: 'Check your name and phone number.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return respond(res, 400, { ok: false, error: 'Enter a valid email address.' });
  }
  if (!Number.isInteger(age) || age < 1 || age > 120) {
    return respond(res, 400, { ok: false, error: 'Enter a valid age.' });
  }
  if (location.length < 2 || interests.length < 1 || interests.length > INTEREST_OPTIONS.size || interests.some((item) => !INTEREST_OPTIONS.has(item))) {
    return respond(res, 400, { ok: false, error: 'Check your location and interests.' });
  }
  if (interests.includes('Other') && !otherInterest) {
    return respond(res, 400, { ok: false, error: 'Please describe your other interest.' });
  }

  const webhookUrl = process.env.N8N_WEBHOOK_URL;
  if (!webhookUrl) {
    return respond(res, 503, { ok: false, error: 'Form submissions are not configured yet.' });
  }

  let target;
  try {
    target = new URL(webhookUrl);
  } catch {
    return respond(res, 500, { ok: false, error: 'Form submissions are not configured correctly.' });
  }
  if (target.protocol !== 'https:') {
    return respond(res, 500, { ok: false, error: 'Form submissions require a secure webhook.' });
  }

  const payload = {
    fullName,
    phone,
    email,
    age,
    interest: interests,
    otherInterest: otherInterest || null,
    location
  };

  try {
    const upstream = await fetch(target.href, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12_000)
    });
    if (!upstream.ok) {
      console.error('n8n interest webhook returned HTTP', upstream.status);
      return respond(res, 502, { ok: false, error: 'The submission service could not accept your details.' });
    }
    return respond(res, 200, { ok: true });
  } catch (error) {
    console.error('n8n interest webhook request failed:', error.name || 'RequestError');
    return respond(res, 502, { ok: false, error: 'The submission service is temporarily unavailable.' });
  }
};
