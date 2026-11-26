import * as z from "zod";
import { FOLLOW_UP_DAYS_RANGE, STATUSES } from "./domain";
import { parseLocalDateTime } from "./time-zone";
import en, { type Dictionary } from "@/i18n/dictionaries/en";

// Form fields arrive as strings; treat blank inputs as "not provided".
const blankToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v;

const optionalText = (max: number) =>
  z.preprocess(blankToUndefined, z.string().trim().max(max).optional());

/**
 * All form schemas, with error messages in the visitor's language. Server
 * actions call this with the request's dictionary (see src/i18n/server.ts).
 */
export function createSchemas(t: Dictionary = en) {
  const v = t.validation;

  const optionalMoney = z.preprocess(
    blankToUndefined,
    z.coerce.number({ error: v.number }).int({ error: v.integer }).nonnegative({ error: v.nonNegative }).optional(),
  );

  // Trim before validating so pasted addresses with stray spaces still pass.
  const emailField = z.string().trim().toLowerCase().pipe(z.email({ error: v.email }));
  const nameField = z.string().trim().min(2, { error: v.nameMin }).max(60, { error: v.nameMax });
  const newPassword = z
    .string()
    .min(8, { error: v.passwordMin })
    .regex(/[a-zA-Z]/, { error: v.passwordLetter })
    .regex(/[0-9]/, { error: v.passwordNumber });

  const SignupSchema = z.object({ name: nameField, email: emailField, password: newPassword });

  const ProfileSchema = z.object({ name: nameField });

  const PreferencesSchema = z.object({
    followUpDays: z.coerce
      .number({ error: v.number })
      .int({ error: v.integer })
      .min(FOLLOW_UP_DAYS_RANGE.min, { error: v.min(t.common.days(FOLLOW_UP_DAYS_RANGE.min)) })
      .max(FOLLOW_UP_DAYS_RANGE.max, { error: v.max(t.common.days(FOLLOW_UP_DAYS_RANGE.max)) }),
  });

  const PasswordSchema = z
    .object({
      // Empty for Google-only accounts setting their first password.
      currentPassword: z.string().optional(),
      newPassword,
      confirmPassword: z.string(),
    })
    .refine((x) => x.newPassword === x.confirmPassword, { path: ["confirmPassword"], error: v.passwordMismatch });

  const ForgotPasswordSchema = z.object({ email: emailField });

  // currentPassword is empty for Google-only accounts, which have none.
  const EmailChangeSchema = z.object({ newEmail: emailField, currentPassword: z.string().optional() });

  const ResetPasswordSchema = z
    .object({ token: z.string(), newPassword, confirmPassword: z.string() })
    .refine((x) => x.newPassword === x.confirmPassword, { path: ["confirmPassword"], error: v.passwordMismatch });

  const LoginSchema = z.object({
    email: emailField,
    password: z.string().min(1, { error: v.passwordRequired }),
  });

  const ApplicationSchema = z
    .object({
      company: z.string().trim().min(1, { error: v.companyRequired }).max(100),
      role: z.string().trim().min(1, { error: v.roleRequired }).max(100),
      location: optionalText(100),
      source: optionalText(60),
      // Only http(s): the URL is rendered as a link, so `javascript:` must be rejected.
      jobUrl: z.preprocess(blankToUndefined, z.url({ protocol: /^https?$/, error: v.url }).optional()),
      salaryMin: optionalMoney,
      salaryMax: optionalMoney,
      status: z.enum(STATUSES).default("WISHLIST"),
      appliedAt: z.preprocess(blankToUndefined, z.coerce.date({ error: v.date }).optional()),
      // Checked against the user's own CVs in the action.
      resumeId: z.preprocess(blankToUndefined, z.string().max(40).optional()),
    })
    .refine((x) => x.salaryMin == null || x.salaryMax == null || x.salaryMax >= x.salaryMin, {
      path: ["salaryMax"],
      error: v.salaryRange,
    });

  const NoteSchema = z.object({
    message: z.string().trim().min(1, { error: v.noteRequired }).max(2000),
  });

  const InterviewSchema = z.object({
    message: z.string().trim().min(1, { error: v.interviewRequired }).max(200),
    // The form sends wall-clock time without a zone; the action reads it in the
    // user's zone first (see scheduleInterview). Jakarta is only the fallback.
    scheduledAt: z.preprocess((value) => parseLocalDateTime(value), z.date({ error: v.date })),
  });

  return { SignupSchema, ProfileSchema, PreferencesSchema, PasswordSchema, LoginSchema, ForgotPasswordSchema, EmailChangeSchema, ResetPasswordSchema, ApplicationSchema, NoteSchema, InterviewSchema };
}

// English-message schemas, used by unit tests.
export const { SignupSchema, LoginSchema, ApplicationSchema } = createSchemas();

export type ApplicationInput = z.infer<ReturnType<typeof createSchemas>["ApplicationSchema"]>;

export type FormState<K extends string = string> =
  | {
      errors?: Partial<Record<K, string[]>>;
      message?: string;
      ok?: boolean;
      // Echo of the submitted fields so the form can be refilled after an error
      // (React resets uncontrolled forms once an action finishes).
      values?: Record<string, string>;
    }
  | undefined;

export function formValues(formData: FormData, omit: string[] = ["password"]) {
  const values: Record<string, string> = {};
  for (const [key, value] of formData) {
    if (typeof value === "string" && !key.startsWith("$") && !omit.includes(key)) values[key] = value;
  }
  return values;
}

export function fieldErrors(error: z.ZodError) {
  return z.flattenError(error).fieldErrors as Record<string, string[]>;
}
