export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { topic, seconds, mimeType, audioBase64, prompt } = JSON.parse(event.body || "{}");
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return { statusCode: 500, body: JSON.stringify({ error: "Falta GEMINI_API_KEY en Netlify" }) };
    }
    if (!audioBase64) {
      return { statusCode: 400, body: JSON.stringify({ error: "No llegó el audio" }) };
    }

    const finalPrompt =
      prompt ||
      `Evalúa este audio de método Feynman sobre "${topic}" (${seconds || 0}s). Sé exigente. Responde SOLO JSON válido: {"accuracy":0-100,"depth":0-100,"clarity":0-100,"feynman":0-100,"well_done":"...","missing_depth":"...","summary_correction":"..."}`;

    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: finalPrompt },
                { inline_data: { mime_type: mimeType || "audio/webm", data: audioBase64 } }
              ]
            }
          ]
        })
      }
    );

    const data = await resp.json();
    return {
      statusCode: resp.status,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: err.message || "Error interno" })
    };
  }
}
