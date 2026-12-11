import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/analyze', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.'
      });
      return;
    }

    const { query, groundedDataSummary } = req.body as {
      query?: string;
      groundedDataSummary?: Record<string, unknown>;
    };

    if (!query || typeof query !== 'string' || !query.trim()) {
      res.status(400).json({ error: 'A non-empty analytical question is required.' });
      return;
    }

    if (!groundedDataSummary || typeof groundedDataSummary !== 'object') {
      res.status(400).json({ error: 'Grounded dataset metrics context is required.' });
      return;
    }

    const systemInstruction = `You are a Senior Corporate Finance & Telecom FP&A Director advising MBA Finance students.
CRITICAL RULES:
1. Base EVERY quantitative statement strictly on the provided JSON metrics from the uploaded dataset. NEVER invent, guess, or hallucinate numbers not present in the JSON.
2. Structure your response clearly into two distinct sections:
   - **[VERIFIED DATASET METRICS]**: Bullet points citing exact figures from the filtered data.
   - **[AI FINANCIAL INTERPRETATION & RECOMMENDATIONS]**: Analytical diagnosis, root-cause drivers, and actionable MBA-level recommendations.
3. If the user asks about liquidity (e.g. Current Ratio) and balanceSheetAvailable is false, explicitly state that Balance Sheet fields (Current Assets, Current Liabilities) are not present in the uploaded CSV, cite the available operating margin/cash-proxy figures instead, and note that students can enter Balance Sheet figures in Module 3.
4. Keep formatting crisp, executive, and concise.`;

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const promptText = `VERIFIED DATASET CONTEXT:\n${JSON.stringify(
      groundedDataSummary,
      null,
      2
    )}\n\nMBA STUDENT QUESTION: ${query.trim()}`;

    const maxRetries = 2;
    let lastError: unknown = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: promptText,
          config: {
            systemInstruction
          }
        });

        const text = response.text;
        if (!text) {
          throw new Error('Empty response received from Gemini.');
        }

        res.json({ answer: text });
        return;
      } catch (err) {
        lastError = err;
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 600 * Math.pow(2, attempt)));
        }
      }
    }

    const message =
      lastError instanceof Error
        ? lastError.message
        : 'Unable to reach the Gemini API service.';
    res.status(502).json({
      error: `Gemini analysis request failed: ${message}`
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
