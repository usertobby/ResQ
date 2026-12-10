import { z } from "zod";

export const positiveInt = z.number().int().min(1).max(2147483647);

export const idParameter = z.string().regex(/^\d+$/).transform(Number).pipe(positiveInt);

export const requiredText = z.string().trim().min(1);
