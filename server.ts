import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface StylistRequestBody {
  photoBase64?: string;
  photoMimeType?: string;
  styleVibes?: string[];
  occasion?: string;
  season?: string;
  budget?: string;
  notes?: string;
}

interface RefineRequestBody {
  currentResult?: unknown;
  refinementPrompt?: string;
  occasion?: string;
  season?: string;
  budget?: string;
}

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const STYLIST_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    styleProfileSummary: {
      type: Type.OBJECT,
      properties: {
        undertoneAndColoring: { type: Type.STRING },
        silhouetteFocus: { type: Type.STRING },
        photoNote: { type: Type.STRING },
      },
      required: ['undertoneAndColoring', 'silhouetteFocus', 'photoNote'],
    },
    colorPalette: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          hex: { type: Type.STRING },
          role: { type: Type.STRING },
          wearTip: { type: Type.STRING },
        },
        required: ['name', 'hex', 'role', 'wearTip'],
      },
    },
    stylingNotes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          guidance: { type: Type.STRING },
          fabrics: { type: Type.STRING },
        },
        required: ['title', 'guidance', 'fabrics'],
      },
    },
    outfits: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          vibeSummary: { type: Type.STRING },
          occasion: { type: Type.STRING },
          estimatedTotal: { type: Type.STRING },
          stylingTip: { type: Type.STRING },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                piece: { type: Type.STRING },
                colorName: { type: Type.STRING },
                colorHex: { type: Type.STRING },
                estimatedPrice: { type: Type.STRING },
                fitNote: { type: Type.STRING },
              },
              required: ['category', 'piece', 'colorName', 'colorHex', 'estimatedPrice', 'fitNote'],
            },
          },
        },
        required: ['title', 'vibeSummary', 'occasion', 'estimatedTotal', 'stylingTip', 'items'],
      },
    },
  },
  required: ['styleProfileSummary', 'colorPalette', 'stylingNotes', 'outfits'],
};

interface ParsedApiError {
  status: number;
  message: string;
  isTransient: boolean;
}

function parseGeminiError(err: unknown): ParsedApiError {
  const raw = err instanceof Error ? err.message : String(err ?? 'Unknown error');

  let extractedMessage = raw;
  let extractedCode: number | undefined;
  let extractedStatus = '';

  try {
    const jsonStart = raw.indexOf('{');
    if (jsonStart !== -1) {
      const parsed = JSON.parse(raw.slice(jsonStart)) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed?.error) {
        extractedCode = parsed.error.code;
        extractedMessage = parsed.error.message ?? raw;
        extractedStatus = parsed.error.status ?? '';
      }
    }
  } catch {
    // Keep raw message if not JSON
  }

  const combined = `${raw} ${extractedMessage} ${extractedStatus}`.toUpperCase();

  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 500, message: 'Server API key is not configured.', isTransient: false };
  }
  if (extractedCode === 403 || combined.includes('PERMISSION_DENIED') || combined.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'API access was denied. Please check your Gemini API key in Settings > Secrets.',
      isTransient: false,
    };
  }
  if (extractedCode === 429 || combined.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'The stylist reached its temporary rate limit. Please wait a few seconds and try again.',
      isTransient: true,
    };
  }
  if (
    extractedCode === 503 ||
    combined.includes('UNAVAILABLE') ||
    combined.includes('HIGH DEMAND') ||
    combined.includes('OVERLOADED') ||
    combined.includes('ETIMEDOUT') ||
    combined.includes('ECONNRESET')
  ) {
    return {
      status: 503,
      message: 'The AI stylist is experiencing a temporary spike in demand. Please try again in a moment.',
      isTransient: true,
    };
  }

  return {
    status: extractedCode && extractedCode >= 400 && extractedCode < 600 ? extractedCode : 500,
    message: extractedMessage || 'Unable to reach the styling service right now.',
    isTransient: false,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateStylistJson(
  ai: GoogleGenAI,
  contents: string | { parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> },
  systemInstruction: string
): Promise<unknown> {
  const attempts: Array<{ model: string; delayMs: number; useLowThinking: boolean }> = [
    { model: 'gemini-4-hydrogen', delayMs: 0, useLowThinking: true },
    { model: 'gemini-4-hydrogen', delayMs: 900, useLowThinking: true },
    { model: 'gemini-3.1-flash-lite', delayMs: 600, useLowThinking: false },
    { model: 'gemini-3.1-flash-lite', delayMs: 1200, useLowThinking: false },
  ];

  let lastError: unknown;

  for (const step of attempts) {
    if (step.delayMs > 0) {
      await sleep(step.delayMs);
    }

    try {
      const response = await ai.models.generateContent({
        model: step.model,
        contents,
        config: {
          systemInstruction,
          ...(step.useLowThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
          responseMimeType: 'application/json',
          responseSchema: STYLIST_RESPONSE_SCHEMA,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Empty response from model');
      }

      return JSON.parse(rawText);
    } catch (err: unknown) {
      lastError = err;
      const parsed = parseGeminiError(err);
      if (!parsed.isTransient) {
        throw err;
      }
    }
  }

  throw lastError;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/recommend', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as StylistRequestBody;
      const styleVibes = Array.isArray(body.styleVibes)
        ? body.styleVibes.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        : [];
      const occasion = typeof body.occasion === 'string' && body.occasion.trim()
        ? body.occasion.trim()
        : 'Dinner Date';
      const season = typeof body.season === 'string' && body.season.trim()
        ? body.season.trim()
        : 'Autumn · Crisp';
      const budget = typeof body.budget === 'string' && body.budget.trim()
        ? body.budget.trim()
        : '$150 – $400';
      const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

      if (styleVibes.length === 0) {
        res.status(400).json({
          error: 'Select at least one style vibe so your stylist knows your aesthetic.',
        });
        return;
      }

      const ai = getGenAIClient();

      const promptLines = [
        'Create a personalized, wearable styling session for a customer.',
        '',
        'Customer Preferences:',
        `- Style Vibes: ${styleVibes.join(', ')}`,
        `- Occasion: ${occasion}`,
        `- Season / Weather: ${season}`,
        `- Total Outfit Budget: ${budget}`,
        notes ? `- Personal Fit, Wardrobe & Comfort Notes: ${notes}` : '',
        body.photoBase64
          ? '- Customer Photo Attached: Warmly observe undertone, natural contrast, and silhouette proportions to recommend colors and cuts that flatter them. If the photo lighting is dim or shadowed, kindly note that without criticizing the user.'
          : '- No Photo Attached: Craft versatile, confidence-boosting styling based on their occasion, season, vibe, and personal notes, and keep color harmony adaptable.',
        '',
        'Output Guidelines:',
        '1. styleProfileSummary: Friendly, natural-sounding personal stylist notes (never robotic or clinical).',
        '2. colorPalette: 5 curated shades with accurate 6-digit hex codes, role (Primary, Neutral Base, Accent, Soft Layer, Finish), and a practical 1-sentence wearTip.',
        '3. stylingNotes: 3 practical silhouette, layering, and fabric suggestions tailored to the season and notes.',
        '4. outfits: 3 distinct, wearable outfit combinations within the requested budget. Each outfit should have 4–5 realistic pieces (Top, Bottom or Dress, Outerwear/Layer if season fits, Footwear, Bag/Accessory) with realistic individual prices summing close to estimatedTotal and a short fitNote per piece.',
      ].filter(Boolean);

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

      if (body.photoBase64 && body.photoMimeType) {
        const cleanBase64 = body.photoBase64.replace(/^data:[^;]+;base64,/, '');
        parts.push({
          inlineData: {
            mimeType: body.photoMimeType,
            data: cleanBase64,
          },
        });
      }

      parts.push({ text: promptLines.join('\n') });

      const resultJson = await generateStylistJson(
        ai,
        { parts },
        'You are a warm, knowledgeable personal wardrobe stylist at Wearable Art. Speak directly to the customer in clear, practical, uplifting fashion language. Never mention machine learning, models, or academic terms. Return strictly valid JSON matching the schema.'
      );

      res.json(resultJson);
    } catch (err: unknown) {
      const parsed = parseGeminiError(err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  app.post('/api/refine', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as RefineRequestBody;
      const refinementPrompt = typeof body.refinementPrompt === 'string'
        ? body.refinementPrompt.trim()
        : '';

      if (!refinementPrompt || !body.currentResult) {
        res.status(400).json({
          error: 'Please enter how you would like to adjust your outfits.',
        });
        return;
      }

      const ai = getGenAIClient();

      const prompt = [
        'A customer wants to adjust their current outfit recommendations.',
        `Occasion: ${body.occasion || 'Not specified'} | Season: ${body.season || 'Not specified'} | Budget: ${body.budget || 'Not specified'}`,
        '',
        `Customer Request: "${refinementPrompt}"`,
        '',
        'Current Recommendations JSON:',
        JSON.stringify(body.currentResult),
        '',
        'Update the recommendations to fulfill the customer request cleanly while keeping any unaffected details cohesive and within budget. Return the full updated JSON matching the schema.',
      ].join('\n');

      const resultJson = await generateStylistJson(
        ai,
        prompt,
        'You are a responsive personal wardrobe stylist at Wearable Art. Adjust the customer’s outfits, pieces, or color palette seamlessly to honor their feedback. Return strictly valid JSON matching the schema.'
      );

      res.json(resultJson);
    } catch (err: unknown) {
      const parsed = parseGeminiError(err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Wearable Art server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((error: unknown) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
