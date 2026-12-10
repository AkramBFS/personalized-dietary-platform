import api, { unwrapResponse } from "./api";
import { getUserFacingErrorMessage } from "./errorMessages";
import { BRAND_ASSISTANT_NAME } from "./brand";

export const sendChatMessage = async (message: string): Promise<string> => {
  try {
    const response = await api.post("chatbot/", { message });
    const data = unwrapResponse(response.data) as { reply?: string } | null;

    if (data && data.reply) {
      return data.reply;
    }

    return `Received an unexpected response from ${BRAND_ASSISTANT_NAME}.`;
  } catch (error: unknown) {
    throw new Error(
      getUserFacingErrorMessage(
        error,
        `${BRAND_ASSISTANT_NAME} is temporarily unavailable. Please try again shortly.`
      )
    );
  }
};
