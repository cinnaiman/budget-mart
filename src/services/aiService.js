import { apiRequest } from "./api";

export const sendAIMessage = async (message) => {
  const data = await apiRequest("/ai/test", {
    method: "POST",
    body: JSON.stringify({ message })
  });

  return data.reply;
};

export const generateMealPlan = async (details) => {
  return apiRequest("/ai/meal-plan", {
    method: "POST",
    body: JSON.stringify(details)
  });
};

export const getRecommendations = async () => {
  return apiRequest("/ai/recommendations");
};

export const optimizeBudget = async (details) => {
  return apiRequest("/ai/budget-optimizer", {
    method: "POST",
    body: JSON.stringify(details)
  });
};
