const s = process.env.AUTH_SECRET;
if (!s || s.length < 32 || new Set(s).size < 12) { console.error('Configure a strong AUTH_SECRET before starting.'); process.exit(1); }
