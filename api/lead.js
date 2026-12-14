// Server-side relay: the site form posts here (same origin), and this forwards
// the lead to the GoHighLevel inbound webhook as JSON. The webhook URL lives in
// the Vercel environment variable GHL_WEBHOOK_URL, so it never appears on the page.
module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  var webhook = process.env.GHL_WEBHOOK_URL;

  try {
    var data = req.body;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (e) { data = {}; }
    }
    if (!data || typeof data !== 'object') data = {};

    // Honeypot: real visitors never fill this field.
    if (data.hp_field) {
      res.status(200).json({ ok: true });
      return;
    }
    delete data.hp_field;

    if (!webhook) {
      console.error('lead relay: GHL_WEBHOOK_URL is not set; lead was NOT forwarded');
      res.status(200).json({ ok: false, error: 'not configured' });
      return;
    }

    var ghlRes = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    res.status(200).json({ ok: true, forwarded: ghlRes.status });
  } catch (err) {
    // Return 200 so the visitor still sees the success state; the error is in Vercel logs.
    console.error('lead relay error:', err);
    res.status(200).json({ ok: false, error: String(err) });
  }
};
