import type { Locale } from "../config";
import en, { type Dictionary } from "./en";
import id from "./id";

export type { Dictionary };

export const DICTIONARIES: Record<Locale, Dictionary> = { en, id };
