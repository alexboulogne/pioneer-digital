// Lead relay: the site form posts here (same origin) and this forwards the lead,
// including the SMS consent record, to the GoHighLevel inbound webhook.
// Set the webhook URL in Vercel → Project → Settings → Environment Variables as
// GHL_WEBHOOK_URL. Until it is set, each lead is written to the Vercel function
// logs (Project → Logs) so nothing is lost.
module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  let data = req.body;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch (e) { data = {}; }
  }
  if (!data || typeof data !== 'object') data = {};

  // Honeypot: people never fill this field; bots do.
  if (data.hp_field) {
    res.status(200).json({ ok: true });
    return;
  }
  delete data.hp_field;

  data.ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim();

  const webhook = process.env.GHL_WEBHOOK_URL;
  if (!webhook) {
    console.log('LEAD (GHL_WEBHOOK_URL not set, not forwarded): ' + JSON.stringify(data));
    res.status(200).json({ ok: true, forwarded: false });
    return;
  }

  try {
    const r = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!r.ok) console.log('LEAD (GHL returned ' + r.status + '): ' + JSON.stringify(data));
    res.status(200).json({ ok: true, forwarded: r.ok });
  } catch (err) {
    console.log('LEAD (forward failed: ' + String(err) + '): ' + JSON.stringify(data));
    res.status(200).json({ ok: true, forwarded: false });
  }
};
