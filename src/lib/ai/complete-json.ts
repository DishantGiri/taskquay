/** Asks the configured AI provider for a JSON answer: Groq, then Gemini, then OpenAI. Null when none is set up or all fail. */
export async function completeJson(prompt: string): Promise<{ value: unknown; provider: string } | null> {
  const signal = () => AbortSignal.timeout(60_000);
  const openAiStyle = async (url: string, key: string, model: string) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: prompt }],
      }),
      signal: signal(),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return json.choices?.[0]?.message?.content;
  };

  const groqKey = (process.env.GROQ_API_KEY || "").trim();
  const geminiKey = (process.env.GEMINI_API_KEY || "").trim();
  const openaiKey = (process.env.OPENAI_API_KEY || "").trim();
  const providers: { name: string; ask: () => Promise<string | undefined> }[] = [];

  if (groqKey) {
    const model = (process.env.GROQ_MODEL || "llama-3.3-70b-versatile").trim();
    providers.push({
      name: `groq:${model}`,
      ask: () => openAiStyle("https://api.groq.com/openai/v1/chat/completions", groqKey, model),
    });
  }
  if (geminiKey) {
    const model = (process.env.GEMINI_MODEL || "gemini-2.0-flash").trim();
    providers.push({
      name: `gemini:${model}`,
      ask: async () => {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": geminiKey },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
            }),
            signal: signal(),
          }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        return json.candidates?.[0]?.content?.parts?.[0]?.text;
      },
    });
  }
  if (openaiKey) {
    const model = (process.env.OPENAI_MODEL || "gpt-4o-mini").trim();
    providers.push({
      name: `openai:${model}`,
      ask: () => openAiStyle("https://api.openai.com/v1/chat/completions", openaiKey, model),
    });
  }

  for (const provider of providers) {
    try {
      const raw = await provider.ask();
      if (raw) return { value: JSON.parse(raw), provider: provider.name };
    } catch (err) {
      console.error(`[ai] ${provider.name} failed:`, err instanceof Error ? err.message : err);
    }
  }
  return null;
}
