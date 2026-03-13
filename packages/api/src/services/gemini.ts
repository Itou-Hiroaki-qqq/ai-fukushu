const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const MODEL = "gemini-2.5-flash";
const MAX_RETRIES = 3;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 32768;
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i += chunkSize) {
    const chunk = bytes.subarray(i, Math.min(i + chunkSize, bytes.byteLength));
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function callGeminiWithRetry(
  url: string,
  body: object,
  retries = MAX_RETRIES
): Promise<string> {
  for (let attempt = 0; attempt < retries; attempt++) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (response.status === 429 && attempt < retries - 1) {
      const delay = Math.pow(2, attempt) * 1000;
      await new Promise((r) => setTimeout(r, delay));
      continue;
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API error ${response.status}: ${errorText}`);
    }

    const data = await response.json() as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error("Gemini API returned empty response");
    }
    const cleaned = text.trim().replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
    return cleaned;
  }
  throw new Error("Gemini API: max retries exceeded");
}

export interface AnalysisResult {
  unitName: string;
  keyConcepts: string[];
  formulas: string[];
  exampleProblems: string[];
  difficultyNotes: string;
  summary: string;
}

export async function analyzeImages(
  apiKey: string,
  images: ArrayBuffer[],
  prompt: string
): Promise<AnalysisResult> {
  const url = `${GEMINI_API_BASE}/${MODEL}:generateContent?key=${apiKey}`;

  const imageParts = images.map((img) => ({
    inlineData: {
      mimeType: "image/jpeg",
      data: arrayBufferToBase64(img),
    },
  }));

  const body = {
    contents: [{
      parts: [
        { text: prompt },
        ...imageParts,
      ],
    }],
    generationConfig: {
      temperature: 0.3,
      topP: 0.95,
      maxOutputTokens: 8192,
      responseMimeType: "application/json",
    },
  };

  const text = await callGeminiWithRetry(url, body);
  const parsed = JSON.parse(text);

  return {
    unitName: parsed.unit_name || "",
    keyConcepts: parsed.key_concepts || [],
    formulas: parsed.formulas || [],
    exampleProblems: parsed.example_problems || [],
    difficultyNotes: parsed.difficulty_notes || "",
    summary: parsed.summary || "",
  };
}

export async function generateText(
  apiKey: string,
  prompt: string
): Promise<string> {
  const url = `${GEMINI_API_BASE}/${MODEL}:generateContent?key=${apiKey}`;

  const body = {
    contents: [{
      parts: [{ text: prompt }],
    }],
    generationConfig: {
      temperature: 0.7,
      topP: 0.95,
      maxOutputTokens: 4096,
      responseMimeType: "application/json",
    },
  };

  return callGeminiWithRetry(url, body);
}
