import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import type { MenuItem } from '../src/data/menuCatalog.ts';
import { getFolderForProduct, slugifyProductName } from '../src/utils/blueprintValidation.ts';
import { resolveSafeProductAssetPath } from './securityEngine.ts';

export interface GeminiImageGenerationResult {
  ok: boolean;
  publicPath?: string;
  error?: string;
  statusCode?: number;
}

let cachedAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

export function buildFoodPhotographyPrompt(item: MenuItem): string {
  const isCakeOrDessert =
    item.cat === 'cakes' ||
    item.cat === 'biscuit_cakes' ||
    item.cat === 'sweets';
  const isChoco = item.cat === 'dairymilk';
  const isDecor = item.cat === 'birthday_store';

  if (isDecor) {
    return `Commercial product studio photograph of ${item.en} (${item.desc}). Realistic party celebration materials arranged neatly on a clean warm wooden table, natural soft lighting, crisp detail, zero text overlays, zero watermarks, zero logos.`;
  }

  if (isChoco) {
    return `Luxury confectionery studio photograph of ${item.en} (${item.desc}). Rich purple and gold gift presentation on dark slate with realistic milk chocolate bars and dry fruits, soft studio lighting, zero text overlays, zero watermarks.`;
  }

  if (isCakeOrDessert) {
    return `Professional bakery food photography of 100% eggless ${item.en} (${item.desc}). Natural dessert textures, appetizing glaze and fresh garnish plated on artisan stoneware in warm bakery lighting, shallow depth of field, zero text overlays, zero watermarks, zero logos.`;
  }

  return `Editorial restaurant food photography of 100% pure vegetarian ${item.en} (${item.desc}). Fresh Indian/cafe plating on dark slate or brass tableware, appetizing steam and natural garnish, warm directional studio lighting, crisp food texture, zero text overlays, zero watermarks, zero logos.`;
}

export async function generateProductFoodPhoto(
  item: MenuItem
): Promise<GeminiImageGenerationResult> {
  const ai = getAiClient();
  if (!ai) {
    return {
      ok: false,
      statusCode: 400,
      error:
        'GEMINI_API_KEY is not configured. Configure it in Settings -> Secrets or upload a custom photo.',
    };
  }

  const folder = getFolderForProduct(item);
  const slug = slugifyProductName(item.en);

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite-image',
      contents: {
        parts: [{ text: buildFoodPhotographyPrompt(item) }],
      },
      config: {
        imageConfig: {
          aspectRatio: '4:3',
        },
      },
    });

    let base64Data = '';
    let mimeType = 'image/png';
    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.thought) continue;
      if (part.inlineData?.data) {
        base64Data = part.inlineData.data;
        mimeType = part.inlineData.mimeType || 'image/png';
        break;
      }
    }

    if (!base64Data) {
      return {
        ok: false,
        statusCode: 502,
        error: 'Gemini returned no image data for this product.',
      };
    }

    const ext = mimeType.includes('jpeg') || mimeType.includes('jpg')
      ? 'jpg'
      : mimeType.includes('webp')
      ? 'webp'
      : 'png';
    const filename = `${item.id}-${slug}-ai-${Date.now()}.${ext}`;
    const resolved = resolveSafeProductAssetPath(folder, filename);
    if (!resolved) {
      return { ok: false, statusCode: 400, error: 'Invalid target product asset path.' };
    }

    fs.mkdirSync(path.dirname(resolved.absolutePath), { recursive: true });
    fs.writeFileSync(resolved.absolutePath, Buffer.from(base64Data, 'base64'));

    return {
      ok: true,
      publicPath: resolved.publicPath,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const isQuotaOrKey =
      message.includes('PERMISSION_DENIED') ||
      message.includes('API_KEY_INVALID') ||
      message.includes('RESOURCE_EXHAUSTED') ||
      message.includes('403') ||
      message.includes('429');
    return {
      ok: false,
      statusCode: isQuotaOrKey ? 403 : 500,
      error: isQuotaOrKey
        ? `Gemini paid image model error: ${message}. Check your paid API key in Settings -> Secrets.`
        : `AI image generation error: ${message}`,
    };
  }
}
