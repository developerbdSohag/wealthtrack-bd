import { getServerEnv } from "@/lib/env";

interface SendTransactionalEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export async function sendTransactionalEmail(
  input: SendTransactionalEmailInput
): Promise<{ delivered: boolean; mode: "resend" | "console" }> {
  const { RESEND_API_KEY, EMAIL_FROM } = getServerEnv();

  if (RESEND_API_KEY) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[Mailer] Resend delivery failed:", errorText);
      return { delivered: false, mode: "resend" };
    }
    return { delivered: true, mode: "resend" };
  }

  // When RESEND_API_KEY is not configured, avoid failing user registration/reset
  // and log only non-production preview details on the server.
  if (process.env.NODE_ENV !== "production") {
    console.info(
      `[Mailer:dev-preview] To=${input.to} Subject="${input.subject}"\n${input.text}`
    );
  }
  return { delivered: false, mode: "console" };
}
