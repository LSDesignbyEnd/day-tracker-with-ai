
import { GoogleGenAI, Type } from "@google/genai";
import { ExpenseCategory } from '../types';

if (!process.env.API_KEY) {
  console.warn("API_KEY environment variable not set. AI features will not work.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

const expenseCategories = Object.values(ExpenseCategory).filter(c => c !== ExpenseCategory.Uncategorized);

export const categorizeExpense = async (description: string): Promise<ExpenseCategory> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY is not configured.");
  }
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Categorize the following expense: "${description}". The category must be one of the following: ${expenseCategories.join(', ')}.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: {
              type: Type.STRING,
              enum: expenseCategories,
              description: 'The category of the expense.',
            },
          },
          required: ['category'],
        },
      },
    });

    const jsonString = response.text.trim();
    const result = JSON.parse(jsonString);

    if (result.category && Object.values(ExpenseCategory).includes(result.category)) {
      return result.category as ExpenseCategory;
    }

    return ExpenseCategory.Miscellaneous;

  } catch (error) {
    console.error("Error categorizing expense with Gemini:", error);
    return ExpenseCategory.Uncategorized;
  }
};

export const summarizeJournalEntry = async (content: string): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY is not configured.");
  }
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Summarize the following journal entry in one or two sentences: "${content}"`,
    });

    return response.text.trim();
  } catch (error) {
    console.error("Error summarizing journal entry with Gemini:", error);
    return "Could not generate summary.";
  }
};
