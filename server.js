require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/generate", async (req, res) => {
  try {
    const { text, voiceId, speed = 0.92, stability = 0.55, similarity = 0.8, style = 0.25 } = req.body || {};
    if (!process.env.ELEVENLABS_API_KEY) {
      return res.status(503).json({ error: "أضف مفتاح ElevenLabs في ملف .env أولاً." });
    }
    if (!text || !text.trim()) return res.status(400).json({ error: "اكتب الحوار أولاً." });
    if (!voiceId || !voiceId.trim()) return res.status(400).json({ error: "أضف Voice ID للشخصية." });
    if (text.length > 5000) return res.status(400).json({ error: "الحد الأقصى 5000 حرف في المرة الواحدة." });

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": process.env.ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
          "Accept": "audio/mpeg"
        },
        body: JSON.stringify({
          text: text.trim(),
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: clamp(stability, 0, 1),
            similarity_boost: clamp(similarity, 0, 1),
            style: clamp(style, 0, 1),
            use_speaker_boost: true,
            speed: clamp(speed, 0.7, 1.2)
          }
        })
      }
    );

    if (!response.ok) {
      const details = await response.text();
      return res.status(response.status).json({ error: "تعذر توليد الصوت من ElevenLabs.", details: details.slice(0, 700) });
    }
    const audio = Buffer.from(await response.arrayBuffer());
    res.set({
      "Content-Type": "audio/mpeg",
      "Content-Disposition": 'inline; filename="character-voice.mp3"',
      "Cache-Control": "no-store"
    });
    res.send(audio);
  } catch (err) {
    res.status(500).json({ error: "حدث خطأ أثناء توليد الصوت.", details: err.message });
  }
});

function clamp(value, min, max) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
}

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Character Voice Studio running on http://localhost:${port}`));