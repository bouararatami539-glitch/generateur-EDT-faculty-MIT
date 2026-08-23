import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "5mb" }));

// Lazy GoogleGenAI getter
function getGenAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

// API Health Check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// AI Prompt Parsing Route
app.post("/api/ai/parse-faculty", async (req, res) => {
  try {
    const { rawText } = req.body;
    if (!rawText || typeof rawText !== "string") {
      res.status(400).json({ error: "Texte brut requis." });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error: "Clé API Gemini non configurée dans l'environnement.",
        fallbackNeeded: true,
      });
      return;
    }

    const prompt = `Tu es un assistant expert en structuration de données de facultés universitaires.
Analyse le texte suivant et extrais les éléments sous forme d'un objet JSON strict respectant exactement cette structure:

{
  "departments": [
    { "id": "dept-1", "name": "Nom du Département", "code": "INFO" }
  ],
  "promotions": [
    { "id": "prom-1", "departmentId": "dept-1", "name": "L1", "groups": ["G1", "G2", "G3", "G4"] }
  ],
  "rooms": [
    { "id": "room-1", "name": "Amphi A", "type": "Amphi", "capacity": 150 },
    { "id": "room-2", "name": "Salle 1", "type": "TD", "capacity": 40 },
    { "id": "room-3", "name": "Labo 1", "type": "TP", "capacity": 25 }
  ],
  "teachers": [
    {
      "id": "t-1",
      "name": "Dr. Nom",
      "departmentId": "dept-1",
      "assignments": [
        {
          "module": "Nom Module",
          "promotionName": "L1",
          "group": "Tous", // "Tous", "G1", "G2", etc.
          "type": "Cours", // "Cours", "TD", ou "TP"
          "sessionsCount": 2, // Nombre de créneaux de 1h30 par semaine
          "preferredRoomType": "Amphi" // "Amphi", "TD", ou "TP"
        }
      ],
      "unavailabilities": [] // Tableau d'objets ex: [{ "dayId": "tue", "slotId": "slot-3" }]
    }
  ]
}

Attention : 
- Pour tous les niveaux et départements, il n'y a qu'une seule section unique (pas de notion de section).
- type de cours : "Cours", "TD", ou "TP".
- type de salle : "Amphi", "TD", ou "TP".
- Convertis la charge horaire en créneaux de 1h30 (ex: 3h = 2 créneaux, 1h30 = 1 créneau).

Texte à analyser:
"""
${rawText}
"""

Renvoie UNIQUEMENT le JSON valide, sans texte additionnel, sans bloc markdown extra.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const jsonText = response.text || "{}";
    const parsedData = JSON.parse(jsonText);
    res.json({ success: true, data: parsedData });
  } catch (err: any) {
    console.error("Erreur parsing IA:", err);
    res.status(500).json({ error: err.message || "Erreur lors du traitement IA." });
  }
});

// AI Schedule Advisory Route
app.post("/api/ai/analyze-schedule", async (req, res) => {
  try {
    const { scheduleSummary } = req.body;
    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({ error: "Clé API Gemini non disponible." });
      return;
    }

    const prompt = `En tant qu'expert en pédagogie et planification universitaire, analyse le bilan d'emploi du temps suivant et donne 3 conseils stratégiques concis en français pour optimiser l'emploi du temps et améliorer l'expérience des étudiants et enseignants.

Résumé de l'emploi du temps:
${JSON.stringify(scheduleSummary, null, 2)}

Formate la réponse sous forme de conseils clairs avec emojis.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    res.json({ success: true, feedback: response.text });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Erreur analyse IA." });
  }
});

async function startServer() {
  // Vite middleware in dev
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] running on http://localhost:${PORT}`);
  });
}

startServer();
