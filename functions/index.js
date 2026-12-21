import { GoogleGenerativeAI } from "@google/generative-ai";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { defineSecret } from "firebase-functions/params";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { buildAiRequest, InvalidRequest } from "./aiRequest.js";

initializeApp();

const geminiApiKey = defineSecret("GEMINI_API_KEY");
const MODEL = "gemini-2.5-flash";
const DAILY_LIMIT = 50; // AI requests per user per UTC day

async function consumeQuota(uid) {
  const db = getFirestore();
  const ref = db.collection("aiUsage").doc(uid);
  const day = new Date().toISOString().slice(0, 10);

  const allowed = await db.runTransaction(async (tx) => {
    const usage = (await tx.get(ref)).data();
    const count = usage?.day === day ? usage.count : 0;
    if (count >= DAILY_LIMIT) return false;
    tx.set(ref, { day, count: count + 1 });
    return true;
  });

  if (!allowed) {
    throw new HttpsError("resource-exhausted", "Daily AI limit reached. Try again tomorrow.");
  }
}

export const ai = onCall(
  { secrets: [geminiApiKey], maxInstances: 5, timeoutSeconds: 60, memory: "512MiB" },
  async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to use the assistant.");

    let aiRequest;
    try {
      aiRequest = buildAiRequest(request.data);
    } catch (error) {
      if (error instanceof InvalidRequest) throw new HttpsError("invalid-argument", error.message);
      throw error;
    }

    await consumeQuota(request.auth.uid);

    try {
      const model = new GoogleGenerativeAI(geminiApiKey.value()).getGenerativeModel({
        model: MODEL,
        generationConfig: aiRequest.json ? { responseMimeType: "application/json" } : {},
      });
      const result = await model.generateContent(aiRequest.parts);
      const text = result.response.text().trim();
      return { result: aiRequest.json ? JSON.parse(text) : text };
    } catch (error) {
      console.error("Gemini request failed:", error);
      throw new HttpsError("internal", "The AI service could not answer.");
    }
  }
);
