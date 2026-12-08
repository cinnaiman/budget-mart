import Groq from "groq-sdk";

export const generateAIResponse = async ({ instructions, message }) => {
  if (!message || typeof message !== "string") {
    throw new Error("A valid message is required.");
  }

  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not configured.");
  }

  const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
  });

  const completion = await groq.chat.completions.create({
    messages: [
      {
        role: "system",
        content: instructions || "You are a helpful Budget Mart assistant."
      },
      {
        role: "user",
        content: message
      }
    ],
    model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
    max_tokens: 1200
  });

  return completion.choices[0]?.message?.content || "";
};
