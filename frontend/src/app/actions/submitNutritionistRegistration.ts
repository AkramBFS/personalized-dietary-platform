"use server";

import { nutritionistRegistrationSchema } from "@/lib/constants";
import { API_BASE_URL } from "@/lib/api";
import { getUserFacingErrorMessage } from "@/lib/errorMessages";

type NutritionistPayload = {
  username: string;
  email: string;
  password: string;
  country_id: number | string;
  specialization_id: number | string;
  years_experience: number | string;
  consultation_price: number | string;
  bio?: string;
  certification_ref: string;
  cert_image: File;
  language_ids: Array<number | string>;
  profile_photo?: File;
};

export async function submitNutritionistRegistration(rawData: NutritionistPayload) {
  const parsed = nutritionistRegistrationSchema.safeParse(rawData);

  if (!parsed.success) {
    throw new Error("Please check your registration details and try again.");
  }

  const body = new FormData();
  body.append("username", parsed.data.username);
  body.append("email", parsed.data.email);
  body.append("password", parsed.data.password);
  body.append("country_id", String(parsed.data.country_id));
  body.append("specialization_id", String(parsed.data.specialization_id));
  body.append("years_experience", String(parsed.data.years_experience));
  body.append("consultation_price", String(parsed.data.consultation_price));
  body.append("certification_ref", parsed.data.certification_ref);
  body.append("cert_image", parsed.data.cert_image);

  if (parsed.data.bio?.trim()) {
    body.append("bio", parsed.data.bio.trim());
  }

  parsed.data.language_ids.forEach((languageId) => {
    body.append("language_ids", String(languageId));
  });

  if (parsed.data.profile_photo) {
    body.append("profile_photo", parsed.data.profile_photo);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}auth/register/nutritionist/`, {
      method: "POST",
      body,
    });
  } catch (err) {
    throw new Error(
      getUserFacingErrorMessage(
        err,
        "Unable to register at the moment. Please try again."
      )
    );
  }

  if (!response.ok) {
    let errorBody: unknown = null;
    try {
      errorBody = await response.json();
    } catch {
      errorBody = null;
    }
    throw new Error(
      getUserFacingErrorMessage(
        { response: { status: response.status, data: errorBody } },
        "Unable to register at the moment. Please try again."
      )
    );
  }

  return response.json();
}
