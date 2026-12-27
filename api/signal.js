const rooms = new Map();
const TTL_MS = 10 * 60 * 1000;

function cleanup() {
  const now = Date.now();
  for (const [code, data] of rooms.entries()) {
    if (now - data.updatedAt > TTL_MS) rooms.delete(code);
  }
}

export default async function handler(req, res) {
  cleanup();
  res.setHeader("Content-Type", "application/json");

  if (req.method === "POST") {
    const { action, code, role, sdp } = req.body || {};
    if (action === "create") {
      const roomCode = Math.random().toString(36).slice(2, 8).toUpperCase();
      rooms.set(roomCode, { offer: sdp || null, answer: null, updatedAt: Date.now() });
      return res.status(200).json({ ok: true, code: roomCode });
    }
    if (action === "set-offer" && code) {
      const cur = rooms.get(code) || { offer: null, answer: null };
      cur.offer = sdp;
      cur.updatedAt = Date.now();
      rooms.set(code, cur);
      return res.status(200).json({ ok: true });
    }
    if (action === "set-answer" && code) {
      const cur = rooms.get(code);
      if (!cur) return res.status(404).json({ ok: false, error: "Room tidak ditemukan" });
      cur.answer = sdp;
      cur.updatedAt = Date.now();
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ ok: false, error: "Permintaan tidak valid" });
  }

  if (req.method === "GET") {
    const code = String(req.query.code || "").toUpperCase();
    const cur = rooms.get(code);
    if (!cur) return res.status(404).json({ ok: false, error: "Room tidak ditemukan atau kadaluarsa" });
    return res.status(200).json({ ok: true, offer: cur.offer, answer: cur.answer });
  }

  return res.status(405).json({ ok: false });
}
