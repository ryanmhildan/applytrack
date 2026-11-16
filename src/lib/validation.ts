import * as z from "zod";
import { FOLLOW_UP_DAYS_RANGE, STATUSES } from "./domain";

// Form fields arrive as strings; treat blank inputs as "not provided".
const blankToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v;

const optionalText = (max: number) =>
  z.preprocess(blankToUndefined, z.string().trim().max(max).optional());

const optionalMoney = z.preprocess(
  blankToUndefined,
  z.coerce
    .number({ error: "Harus berupa angka." })
    .int({ error: "Harus bilangan bulat." })
    .nonnegative({ error: "Tidak boleh negatif." })
    .optional(),
);

// Trim before validating so pasted addresses with stray spaces still pass.
const emailField = z.string().trim().toLowerCase().pipe(z.email({ error: "Email tidak valid." }));

const nameField = z.string().trim().min(2, { error: "Nama minimal 2 karakter." }).max(60, { error: "Maksimal 60 karakter." });

const newPassword = z
  .string()
  .min(8, { error: "Minimal 8 karakter." })
  .regex(/[a-zA-Z]/, { error: "Harus mengandung huruf." })
  .regex(/[0-9]/, { error: "Harus mengandung angka." });

export const SignupSchema = z.object({
  name: nameField,
  email: emailField,
  password: newPassword,
});

export const ProfileSchema = z.object({ name: nameField });

export const PreferencesSchema = z.object({
  followUpDays: z.coerce
    .number({ error: "Harus berupa angka." })
    .int({ error: "Harus bilangan bulat." })
    .min(FOLLOW_UP_DAYS_RANGE.min, { error: `Minimal ${FOLLOW_UP_DAYS_RANGE.min} hari.` })
    .max(FOLLOW_UP_DAYS_RANGE.max, { error: `Maksimal ${FOLLOW_UP_DAYS_RANGE.max} hari.` }),
});

export const PasswordSchema = z
  .object({
    // Empty for Google-only accounts setting their first password.
    currentPassword: z.string().optional(),
    newPassword,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    error: "Konfirmasi password tidak sama.",
  });

export const LoginSchema = z.object({
  email: emailField,
  password: z.string().min(1, { error: "Password wajib diisi." }),
});

export const ApplicationSchema = z
  .object({
    company: z.string().trim().min(1, { error: "Nama perusahaan wajib diisi." }).max(100),
    role: z.string().trim().min(1, { error: "Posisi wajib diisi." }).max(100),
    location: optionalText(100),
    source: optionalText(60),
    // Only http(s): the URL is rendered as a link, so `javascript:` must be rejected.
    jobUrl: z.preprocess(
      blankToUndefined,
      z.url({ protocol: /^https?$/, error: "URL harus diawali http:// atau https://" }).optional(),
    ),
    salaryMin: optionalMoney,
    salaryMax: optionalMoney,
    status: z.enum(STATUSES).default("WISHLIST"),
    appliedAt: z.preprocess(
      blankToUndefined,
      z.coerce.date({ error: "Tanggal tidak valid." }).optional(),
    ),
  })
  .refine((v) => v.salaryMin == null || v.salaryMax == null || v.salaryMax >= v.salaryMin, {
    path: ["salaryMax"],
    error: "Gaji maksimum harus ≥ gaji minimum.",
  });

export type ApplicationInput = z.infer<typeof ApplicationSchema>;

export const NoteSchema = z.object({
  message: z.string().trim().min(1, { error: "Catatan tidak boleh kosong." }).max(2000),
});

export const InterviewSchema = z.object({
  message: z.string().trim().min(1, { error: "Isi jenis interview." }).max(200),
  scheduledAt: z.coerce.date({ error: "Tanggal tidak valid." }),
});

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
