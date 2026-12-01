import express, { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { FRAGRANCE_NOTES } from "./src/data/catalog";
import { getCatalogRepository } from "./src/server/catalogRepository";
import {
  FRAGRANCE_ATMOSPHERES,
  FRAGRANCE_OCCASIONS,
} from "./src/engine/contextRecommendationEngine";
import { evaluateComposition } from "./src/engine/evaluationEngine";
import type {
  AdminImportRecordInput,
  BlendSelection,
  DataCompletenessStatus,
  FragranceAtmosphere,
  FragranceOccasion,
  PerfumeGender,
  ScentProfile,
} from "./src/types/fragrance";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface MatchRequestBody {
  selection?: BlendSelection;
  limit?: number;
  gender?: PerfumeGender | "all";
  occasion?: string;
  atmosphere?: string;
}

function parseGenderParam(raw: unknown): PerfumeGender | "all" {
  if (
    raw === "masculine" ||
    raw === "feminine" ||
    raw === "unisex" ||
    raw === "unknown"
  ) {
    return raw;
  }
  return "all";
}

function parseOccasionParam(raw: unknown): FragranceOccasion | undefined {
  if (typeof raw === "string" && (FRAGRANCE_OCCASIONS as string[]).includes(raw)) {
    return raw as FragranceOccasion;
  }
  return undefined;
}

function parseAtmosphereParam(raw: unknown): FragranceAtmosphere | undefined {
  if (typeof raw === "string" && (FRAGRANCE_ATMOSPHERES as string[]).includes(raw)) {
    return raw as FragranceAtmosphere;
  }
  return undefined;
}

const critiqueCache = new Map<string, { critique: string; model: string; createdAt: number }>();
const CRITIQUE_CACHE_MAX = 120;

interface CritiqueRequestBody {
  locale?: "en" | "fa";
  fragranceName?: string;
  alchemistName?: string;
  pyramid?: { top: number; heart: number; base: number };
  dominantFamily?: string | null;
  dominantAccords?: { accord: string; weight: number }[];
  notes?: { name: string; layer: string; percentage: number }[];
  topMatch?: {
    name: string;
    house: string;
    similarityScore: number;
    confidenceScore?: number;
    matchTier?: string;
    sharedNotes: string[];
    sharedAccords: string[];
    keyDifferences: string[];
    completeness?: string;
  } | null;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize indexed reference catalog once at startup
  const catalogRepo = getCatalogRepository();
  console.log(
    `Loaded reference catalog: ${catalogRepo.getPerfumeCount()} perfumes (${catalogRepo.getStats().totalMaterials} canonical materials)`
  );

  app.use(express.json({ limit: "1mb" }));

  // Public summary for Landing / Footer transparency (never ships full catalog to browser)
  app.get("/api/catalog/summary", (_req: Request, res: Response) => {
    const stats = catalogRepo.getStats();
    res.json({
      stats,
      attribution: {
        name: "Scento",
        url: "https://www.scento.com/perfume-database",
        license: "CC BY 4.0",
      },
    });
  });

  // Dynamic server-side similarity matching across the full indexed catalog
  app.post("/api/match", (req: Request, res: Response) => {
    const body = req.body as MatchRequestBody;
    if (!body || !body.selection || typeof body.selection !== "object") {
      res.status(400).json({ error: "A valid blend selection object is required." });
      return;
    }

    const sanitizedSelection: BlendSelection = {};
    for (const [noteId, rawCount] of Object.entries(body.selection)) {
      const count = Number(rawCount);
      if (Number.isFinite(count) && count > 0) {
        sanitizedSelection[noteId] = Math.min(200, Math.floor(count));
      }
    }

    if (Object.keys(sanitizedSelection).length === 0) {
      res.status(400).json({ error: "Select at least one fragrance note before matching." });
      return;
    }

    const limit = typeof body.limit === "number" ? body.limit : 8;
    const gender = parseGenderParam(body.gender);
    const occasion = parseOccasionParam(body.occasion);
    const atmosphere = parseAtmosphereParam(body.atmosphere);
    const response = catalogRepo.match(sanitizedSelection, FRAGRANCE_NOTES, {
      limit,
      gender,
      occasion,
      atmosphere,
    });
    res.json(response);
  });

  // Public Fragrance Library search, filter & detail endpoints
  app.get("/api/library/perfumes", (req: Request, res: Response) => {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 18);
    const q = typeof req.query.q === "string" ? req.query.q : "";
    const house = typeof req.query.house === "string" ? req.query.house : "";
    const family = typeof req.query.family === "string" ? req.query.family : "";
    const note = typeof req.query.note === "string" ? req.query.note : "";
    const gender = parseGenderParam(req.query.gender);

    const result = catalogRepo.queryLibrary({
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 18,
      q,
      house,
      family,
      note,
      gender,
    });
    res.setHeader("Cache-Control", "public, max-age=60");
    res.json(result);
  });

  app.get("/api/library/perfumes/:id", (req: Request, res: Response) => {
    const id = String(req.params.id ?? "").trim();
    if (!id) {
      res.status(400).json({ error: "Perfume ID is required." });
      return;
    }
    const perfume = catalogRepo.getPerfumeById(id);
    if (!perfume) {
      res.status(404).json({ error: "Reference perfume not found in catalog." });
      return;
    }
    res.setHeader("Cache-Control", "public, max-age=120");
    res.json({
      perfume,
      attribution: {
        name: "Scento Perfume Database (CC BY 4.0)",
        url: "https://www.scento.com/perfume-database",
        license: "CC BY 4.0",
      },
    });
  });

  // Grounded Formulation Evaluation endpoint (deterministic engine + optional grounded AI commentary)
  app.post("/api/evaluation", async (req: Request, res: Response) => {
    const body = req.body as {
      selection?: BlendSelection;
      scentProfile?: ScentProfile | null;
      locale?: "en" | "fa";
      includeAi?: boolean;
    };

    if (!body || !body.selection || typeof body.selection !== "object") {
      res.status(400).json({ error: "A valid blend selection object is required." });
      return;
    }

    const sanitizedSelection: BlendSelection = {};
    for (const [noteId, rawCount] of Object.entries(body.selection)) {
      const count = Number(rawCount);
      if (Number.isFinite(count) && count > 0) {
        sanitizedSelection[noteId] = Math.min(200, Math.floor(count));
      }
    }

    const report = evaluateComposition(
      sanitizedSelection,
      FRAGRANCE_NOTES,
      body.scentProfile ?? null
    );

    if (!body.includeAi || report.isEmpty) {
      res.json({ report, aiStatus: "deterministic" });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      res.json({ report, aiStatus: "deterministic" });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } },
      });
      const isFa = body.locale === "fa";
      const prompt = [
        isFa
          ? "Write a concise 2-sentence perfumery formulation specialist takeaway in refined Persian (فارسی) strictly summarizing the technical scores and risks below."
          : "Write a concise 2-sentence perfumery formulation specialist takeaway strictly summarizing the technical scores and risks below.",
        `Structural Quality: ${report.structuralQuality.score}/100 (${report.structuralQuality.explanation})`,
        `Olfactory Harmony: ${report.olfactoryHarmony.score}/100 (${report.olfactoryHarmony.explanation})`,
        `Formulation Performance: ${report.formulationPerformance.score}/100 (Volatility ${report.formulationPerformance.volatilityIndex}, Tenacity proxy ${report.formulationPerformance.longevityProxy}, Intensity ${report.formulationPerformance.odorIntensityIndex})`,
        `Strengths: ${report.specialistAnalysis.worksWell.join("; ") || "none"}`,
        `Risks: ${report.specialistAnalysis.structuralRisks.join("; ") || "none"}`,
        "Strictly do NOT invent wear-time hours, IFRA compliance, or commercial perfume names.",
      ].join("\n");

      const aiResp = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction:
            "You are a senior fragrance formulation chemist interpreting deterministic lab metrics. Never fabricate wear-time hours, IFRA claims, or external perfume names.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      const commentary = aiResp.text?.trim();
      if (
        commentary &&
        commentary.length >= 25 &&
        commentary.length <= 900 &&
        !/\b(IFRA|lasts\s+\d+\s*(hours?|hrs?))\b/i.test(commentary)
      ) {
        report.aiCommentary = commentary;
        report.aiCommentaryStatus = "ai-live";
      }
    } catch {
      // Deterministic evaluation report remains authoritative and complete
    }

    res.json({ report, aiStatus: report.aiCommentaryStatus ?? "deterministic" });
  });

  // Admin catalog stats & paginated browser
  app.get("/api/admin/catalog", (req: Request, res: Response) => {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 15);
    const q = typeof req.query.q === "string" ? req.query.q : "";
    const source = typeof req.query.source === "string" ? req.query.source : "";
    const family = typeof req.query.family === "string" ? req.query.family : "";
    const gender = parseGenderParam(req.query.gender);
    const rawComp = typeof req.query.completeness === "string" ? req.query.completeness : "all";
    const completeness: DataCompletenessStatus | "all" =
      rawComp === "complete" || rawComp === "partial" || rawComp === "minimal"
        ? rawComp
        : "all";

    const result = catalogRepo.queryCatalog({
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 15,
      q,
      source,
      completeness,
      gender,
      family,
    });
    res.json(result);
  });

  // Incremental runtime catalog expansion
  app.post("/api/admin/import", (req: Request, res: Response) => {
    const body = req.body as { records?: AdminImportRecordInput[] };
    if (!body || !Array.isArray(body.records) || body.records.length === 0) {
      res.status(400).json({ error: "Provide a non-empty 'records' array of perfume objects." });
      return;
    }
    if (body.records.length > 500) {
      res.status(400).json({ error: "Batch size limited to 500 records per request." });
      return;
    }

    const result = catalogRepo.upsertPerfumes(body.records, { persist: true });
    res.json(result);
  });

  // Grounded AI interpretation layer (never invents perfumes or unverified claims)
  app.post("/api/critique", async (req: Request, res: Response) => {
    const body = req.body as CritiqueRequestBody;
    if (!body || !Array.isArray(body.notes) || body.notes.length === 0) {
      res.status(400).json({ error: "A non-empty fragrance blend is required." });
      return;
    }

    const cacheKey = JSON.stringify({
      locale: body.locale === "fa" ? "fa" : "en",
      fragranceName: body.fragranceName ?? "",
      alchemistName: body.alchemistName ?? "",
      pyramid: body.pyramid ?? null,
      dominantFamily: body.dominantFamily ?? null,
      notes: body.notes ?? [],
      topMatchId: body.topMatch ? `${body.topMatch.name}::${body.topMatch.house}::${body.topMatch.similarityScore}` : null,
    });

    const forceRefresh = Boolean((body as { forceRefresh?: boolean }).forceRefresh);
    if (!forceRefresh) {
      const cached = critiqueCache.get(cacheKey);
      if (cached) {
        res.json({
          critique: cached.critique,
          source: "ai",
          cached: true,
          model: cached.model,
        });
        return;
      }
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      res.json({
        critique: null,
        source: "deterministic",
        cached: false,
        unavailable: true,
        reason: "Editorial AI critique unavailable: GEMINI_API_KEY is not configured.",
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const noteLines = body.notes
        .map((n) => `${n.name} (${n.layer}, ${n.percentage.toFixed(1)}%)`)
        .join("; ");
      const accordLines = (body.dominantAccords ?? [])
        .map((a) => `${a.accord} (${a.weight}%)`)
        .join(", ");
      const matchSummary = body.topMatch
        ? `Closest deterministic catalog match: ${body.topMatch.name} by ${body.topMatch.house} (${body.topMatch.similarityScore}% algorithmic estimate; tier: ${body.topMatch.matchTier ?? "exploratory"}; catalog completeness: ${body.topMatch.completeness ?? "complete"}). Shared notes: ${body.topMatch.sharedNotes.join(", ") || "none"}. Shared accords: ${body.topMatch.sharedAccords.join(", ") || "none"}. Key differences: ${body.topMatch.keyDifferences.join("; ")}.`
        : "No close reference match reached threshold in the catalog.";

      const isPersian = body.locale === "fa";
      const prompt = [
        isPersian
          ? `Compose a concise, sensory perfumery editorial critique in refined Persian (فارسی, 85-115 words, 2 short paragraphs) for a virtual fragrance composition. Keep any official commercial perfume names and perfume house names in their original Latin spelling.`
          : `Compose a concise, sensory perfumery editorial critique (85-115 words, 2 short paragraphs) for a virtual fragrance composition.`,
        `Title: "${body.fragranceName || "Untitled Composition"}" by ${body.alchemistName || "Atelier Guest"}.`,
        `Olfactory family: ${body.dominantFamily || "Mixed"}.`,
        `Pyramid distribution: Top ${body.pyramid?.top ?? 0}%, Heart ${body.pyramid?.heart ?? 0}%, Base ${body.pyramid?.base ?? 0}%.`,
        `Virtual blend shares: ${noteLines}.`,
        `Dominant accords: ${accordLines || "Balanced"}.`,
        matchSummary,
        `Strict grounding requirements: ONLY reference the user's exact notes, proportions, and the single deterministic reference match provided above. Do NOT name any other commercial perfumes, invent similarity percentages, fabricate chemical/IFRA safety claims, estimate wear-time in hours, or imply brand endorsement. Keep the tone refined, tactile, and grounded.`,
      ].join("\n");

      const runCritique = async () =>
        ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: prompt,
          config: {
            systemInstruction:
              "You are a senior fragrance archivist interpreting deterministic perfumery lab outputs. Never introduce commercial perfume names not supplied in the prompt, never invent similarity scores, and never fabricate chemical stability, longevity hours, or skin safety claims.",
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });

      let response;
      try {
        response = await runCritique();
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message : "";
        if (msg.includes("503") || msg.includes("429") || msg.includes("UNAVAILABLE")) {
          await new Promise((r) => setTimeout(r, 700));
          response = await runCritique();
        } else {
          throw firstErr;
        }
      }

      const text = response.text?.trim();
      const failsGrounding =
        !text ||
        text.length < 35 ||
        text.length > 1800 ||
        /\b(IFRA|skin toxicity|toxicology|chemical compliance|lasts\s+\d+\s*(hours?|hrs?))\b/i.test(
          text
        ) ||
        /(ساعت\s+ماندگاری|تضمین\s+پوستی|استاندارد\s+IFRA)/.test(text);

      if (failsGrounding) {
        res.json({
          critique: null,
          source: "deterministic",
          cached: false,
          unavailable: true,
          reason: "Editorial AI response failed grounding validation.",
        });
        return;
      }

      if (critiqueCache.size >= CRITIQUE_CACHE_MAX) {
        const oldestKey = critiqueCache.keys().next().value;
        if (oldestKey) critiqueCache.delete(oldestKey);
      }
      critiqueCache.set(cacheKey, {
        critique: text,
        model: "gemini-4-hydrogen",
        createdAt: Date.now(),
      });

      res.json({ critique: text, source: "ai", cached: false, model: "gemini-4-hydrogen" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to generate editorial critique.";
      res.json({
        critique: null,
        source: "deterministic",
        cached: false,
        unavailable: true,
        reason: message,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Virtual Perfume Lab server listening on http://localhost:${PORT}`);
  });
}

startServer();
