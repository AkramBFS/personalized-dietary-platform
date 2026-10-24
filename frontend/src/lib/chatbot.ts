import api, { unwrapResponse } from "./api";
import { getUserFacingErrorMessage } from "./errorMessages";

export const sendChatMessage = async (message: string): Promise<string> => {
  try {
    const response = await api.post("chatbot/", { message });
    const data = unwrapResponse(response.data) as { reply?: string } | null;

    if (data && data.reply) {
      return data.reply;
    }

    return "Received an unexpected response from NutriBot.";
  } catch (error: unknown) {
    throw new Error(
      getUserFacingErrorMessage(
        error,
        "NutriBot is temporarily unavailable. Please try again shortly."
      )
    );
  }
};
