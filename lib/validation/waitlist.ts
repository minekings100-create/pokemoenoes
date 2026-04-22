import { z } from "zod";

export const waitlistSchema = z.object({
  email: z.string().trim().email("Ongeldig e-mailadres").max(254),
  consent: z.boolean().refine((v) => v === true, {
    message: "Consent is verplicht",
  }),
});

export type WaitlistInput = z.infer<typeof waitlistSchema>;
