import { z } from "zod";

export const MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_PROFILE_PHOTO_MB = 5;
export const MAX_CERT_BYTES = 10 * 1024 * 1024;
export const MAX_CERT_MB = 10;

const isFile = (value: unknown): value is File =>
  typeof File !== "undefined" && value instanceof File;

export const stepSchemas = [
  z.object({
    country: z.string().min(1, "Please select your country"),
    language: z.string().min(1, "Please select your preferred language"),
  }), // Step 1
  z
    .object({
      goal: z.string().min(1, "Please select a primary goal"),
      goalCustom: z.string().optional(),
    })
    .refine(
      (data) => {
        if (data.goal === "Other") {
          return Boolean(data.goalCustom && data.goalCustom.trim().length > 0);
        }
        return true;
      },
      {
        message: "Please describe your custom goal",
        path: ["goalCustom"],
      },
    ), // Step 2
  z.object({
    activityLevel: z.string().min(1, "Please select your activity level"),
  }), // Step 3
  z.object({
    diet: z.string().min(1, "Please select a dietary preference"),
  }), // Step 4
  z.object({
    age: z
      .number({ message: "Please enter a valid age" })
      .min(16, "Age must be at least 16")
      .max(100, "Age must be 100 or under"),
    weight: z
      .number({ message: "Please enter a valid weight" })
      .min(30, "Weight must be at least 30 kg")
      .max(300, "Weight must be 300 kg or under"),
    gender: z.enum(["male", "female"], {
      message: "Please select your gender",
    }),
  }), // Step 5
  z.object({
    height: z
      .number({ message: "Please enter a valid height" })
      .min(120, "Height must be at least 120 cm")
      .max(250, "Height must be 250 cm or under"),
  }), // Step 6
  z.object({}), // Step 7 - BMI display only, no validation needed
  z
    .object({
      medicalConditions: z
        .array(z.string())
        .min(1, "Please select at least one option (or 'None')"),
      medicalConditionsCustom: z.string().optional(),
    })
    .refine(
      (data) => {
        if (data.medicalConditions.includes("Other")) {
          return Boolean(
            data.medicalConditionsCustom &&
              data.medicalConditionsCustom.trim().length > 0,
          );
        }
        return true;
      },
      {
        message: "Please specify your medical condition",
        path: ["medicalConditionsCustom"],
      },
    ), // Step 8
  z.object({
    firstName: z
      .string()
      .min(1, "First name is required")
      .min(2, "First name must be at least 2 characters"),
    lastName: z
      .string()
      .min(1, "Last name is required")
      .min(2, "Last name must be at least 2 characters"),
    email: z.string().email("Please enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .refine((password) => !/^\d+$/.test(password), {
        message: "Password cannot contain only numbers",
      }),
    profilePhoto: z
      .custom<File | null | undefined>(
        (value) => value == null || isFile(value),
        "Profile photo must be an image file",
      )
      .refine((file) => !file || file.size <= MAX_PROFILE_PHOTO_BYTES, {
        message: `Profile photo must be ${MAX_PROFILE_PHOTO_MB} MB or smaller`,
      })
      .optional(),
  }), // Step 9
  z.object({
    agreedToTerms: z.literal(true, {
      message: "Please agree to the Terms of Service to complete registration",
    }),
  }), // Step 10
];

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Please enter a valid email address"),
  password: z
    .string()
    .min(1, "Password is required")
    .min(8, "Password must be at least 8 characters"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const nutritionistRegistrationSchema = z.object({
  username: z
    .string()
    .min(3, "Full name must be at least 3 characters")
    .max(30, "Full name must be at most 30 characters"),
  email: z
    .string()
    .min(1, "Email is required")
    .email("Please enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .refine((password) => !/^\d+$/.test(password), {
      message: "Password cannot contain only numbers",
    }),
  country_id: z.coerce
    .number()
    .int("Please select a valid country")
    .positive("Please select your country"),
  specialization_id: z.coerce
    .number()
    .int("Please select a valid specialization")
    .positive("Please select your specialization"),
  years_experience: z.coerce
    .number({ message: "Please enter years of experience" })
    .int("Years of experience must be a whole number")
    .min(0, "Years of experience cannot be negative"),
  consultation_price: z.coerce
    .number({ message: "Please enter a valid consultation price" })
    .min(0, "Consultation price cannot be negative"),
  bio: z.string().optional(),
  certification_ref: z
    .string()
    .min(1, "Certification reference is required"),
  cert_image: z
    .custom<File>(
      (value) => value instanceof File && value.size > 0,
      "Certification document is required",
    )
    .refine((file) => file.size <= MAX_CERT_BYTES, {
      message: `Certification document must be ${MAX_CERT_MB} MB or smaller`,
    }),
  language_ids: z
    .array(z.coerce.number().int().positive("Invalid language selection"))
    .min(1, "Please select at least one language"),
  profile_photo: z
    .custom<File | null | undefined>(
      (value) => value == null || isFile(value),
      "Profile photo must be an image file",
    )
    .refine((file) => !file || file.size <= MAX_PROFILE_PHOTO_BYTES, {
      message: `Profile photo must be ${MAX_PROFILE_PHOTO_MB} MB or smaller`,
    })
    .optional(),
});

export type NutritionistRegistrationInput = z.infer<
  typeof nutritionistRegistrationSchema
>;
