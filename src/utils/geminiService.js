import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "../firebase";
import { getLocalDate } from "./dateUtils";
import { parseExpenseOffline, sanitizeParsedExpense, summarizeLedger } from "./expenseParsing";

// The Gemini key lives only in the `ai` Cloud Function (see functions/index.js).
// This flag is not a secret: it says whether that function has been deployed.
export const isDemoMode = import.meta.env.VITE_AI_ENABLED !== "true";

async function callAI(payload) {
  const { data } = await httpsCallable(getFunctions(app), "ai")(payload);
  return data.result;
}

/** Answers a question about the user's spending. */
export const chatWithAI = async (message, expenses, currency = "₹") => {
  if (isDemoMode) {
    if (message.toLowerCase().includes("total")) {
      const total = expenses.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
      return `[DEMO MODE] Based on your ledger, your total lifetime spending is ${currency}${total.toFixed(2)}.`;
    }
    return "[DEMO MODE] Full AI answers are not enabled yet. I can still log expenses if you use the 'Spent 250 on coffee' format.";
  }

  try {
    return await callAI({
      action: "chat",
      message,
      currency,
      ledgerSummary: JSON.stringify(summarizeLedger(expenses)),
    });
  } catch (error) {
    console.error("AI chat failed:", error);
    if (error.code === "functions/resource-exhausted") return error.message;
    return "Sorry, the assistant could not answer right now. Please try again in a moment.";
  }
};

/** Parses a sentence into an expense, or returns null if it could not be read. */
export const parseExpense = async (text, categories = []) => {
  if (isDemoMode) return sanitizeParsedExpense(parseExpenseOffline(text, categories), categories);

  try {
    const raw = await callAI({ action: "parseExpense", text, categories, today: getLocalDate() });
    return sanitizeParsedExpense(raw, categories);
  } catch (error) {
    console.error("AI expense parsing failed:", error);
    return null;
  }
};

/** Reads a receipt image. Throws if the AI service fails. */
export const parseReceiptImage = async (image, mimeType, categories = []) => {
  if (isDemoMode) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    return sanitizeParsedExpense(
      { name: "Supermart Store", amount: 42.85, category: "Shopping" },
      categories
    );
  }

  const raw = await callAI({
    action: "parseReceipt",
    image,
    mimeType,
    categories,
    today: getLocalDate(),
  });
  return sanitizeParsedExpense(raw, categories);
};
