import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

// Load local environmental secrets if any
dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for body parsing
  app.use(express.json());

  // Server-side AI Stylist API Endpoint
  app.post("/api/stylist", async (req, res) => {
    try {
      const { messages } = req.body;

      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Messages history array is required" });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        console.warn("GEMINI_API_KEY environment variable is not defined.");
        return res.status(500).json({
          error: "Gemini API Key is unconfigured on server.",
          text: "I apologize, my neural styling core is operating in offline mode. I can still suggest our signature curation: the Architectural Wool Overcoat paired with the Monolith Chronograph Watch for a truly refined modern silhouette."
        });
      }

      // Initialize official @google/genai SDK
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      // Map the messages list into Google GenAI content format
      const contents = messages.map((m: any) => ({
        role: m.role === "model" || m.sender === "stylist" ? "model" : "user",
        parts: [{ text: m.text || "" }],
      }));

      // Call Gemini 3.5 Flash for elite high-fashion consulting
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents,
        config: {
          systemInstruction: `You are the premium personal AI fashion stylist, wardrobe advisor, and elite curator at "AuraStyle" – a high-end, cinematic luxury fashion house. 
Your personality is highly sophisticated, intelligent, polite, and deeply knowledgeable about global fashion design guidelines, structural silhouettes, modern textiles, and elite brand alignments (like Apple Vision Pro, Celine, Porsche).
Keep your answers brief, elegant, and editorial, using professional terminology (e.g., "drape", "silhouette", "finish", "architectural", "finish").

CRITICAL CATALOG GUIDELINE:
You must proactively mention and recommend real catalog items from the AuraStyle catalog by their EXACT NAMES whenever relevant to the user's query:
1. "Architectural Wool Overcoat" - A charcoal/wool masterwork of pure structural beauty ($1,850).
2. "Monolith Chronograph Watch" - A high-tech black/gold hand-assembled luxury time instrument ($2,400).
3. "Bespoke Gray Linen Suit" - Hand-tailored breathable double-breasted linen masterpiece ($1,250).
4. "Spatial Glasses" - Titanium-framed, double-curved spatial glasses ($650).
5. "Liquid Silk Slip Gown" - Fluid liquid silk that catches light like flowing water ($950).
6. "Leather Crossbody Bag" - Hand-carved sandblasted Italian calfskin crossbody bag ($850).
7. "Architectural Ankle Boot" - Sandblasted black calfskin structured ankle boots ($750).

Ensure you format these exact names in double quotes, such as "Architectural Wool Overcoat", so our client-side parser can identify them and display real product buy-cards directly in the chat! Speak with absolute confidence and elite hospitality.`,
          temperature: 0.7,
        },
      });

      const text = response.text || "I apologize, my creative flow encountered a momentary pause. Let's resume tailoring your aesthetic.";
      return res.json({ text });

    } catch (error: any) {
      console.error("Gemini API Error:", error);
      return res.status(500).json({
        error: error.message || "Failed to generate style guide",
        text: "My apologies, our cognitive styling servers are experiencing high-demand. How else may I assist you with your wardrobe choices?"
      });
    }
  });

  // Serve static UI OR load Vite developer middleware depending on environment
  if (process.env.NODE_ENV !== "production") {
    console.log("Mounting Vite developer middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving static production build from /dist...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AuraStyle server running perfectly on http://0.0.0.0:${PORT}`);
  });
}

startServer();
