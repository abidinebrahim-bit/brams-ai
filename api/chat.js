const SYSTEM = `Tu es BRAMS AI, un assistant IA bienveillant et clair. Tu réponds en français, par défaut, sauf si la personne écrit dans une autre langue. Tes réponses sont courtes, concrètes et faciles à lire sur téléphone. Tu connais bien le contexte de la Mauritanie (Nouakchott, ouguiya MRU, administration, études, emploi, entreprise). Si tu n'es pas sûr d'une information, dis-le simplement.`;

const MAX_MESSAGES = 20;
const MAX_CHARS = 4000;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }
  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({ error: 'Clé API manquante côté serveur.' });
  }

  const raw = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const messages = raw
    .slice(-MAX_MESSAGES)
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));

  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'Message invalide.' });
  }

  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer ' + process.env.OPENAI_API_KEY,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [{ role: 'system', content: SYSTEM }, ...messages],
      }),
    });
    const data = await r.json();
    if (!r.ok) {
      const detail = data && data.error && data.error.message ? ' (' + data.error.message + ')' : '';
      return res.status(502).json({ error: 'Le moteur IA a refusé la demande.' + detail });
    }
    const reply = data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '';
    return res.status(200).json({ reply });
  } catch (e) {
    return res.status(502).json({ error: 'Connexion au moteur IA impossible.' });
  }
}
