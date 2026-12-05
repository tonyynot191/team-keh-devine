
import "server-only";

import { Resend } from "resend";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

type SendEmailResult =
  | {
      success: true;
      messageId: string;
    }
  | {
      success: false;
      reason: string;
    };

export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() &&
    process.env.RESEND_FROM_EMAIL?.trim()
  );
}

export async function sendEmail(
  input: SendEmailInput
): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();

  if (!apiKey || !from) {
    return {
      success: false,
      reason: "Email service is not configured.",
    };
  }

  if (
    !input.to.trim() ||
    !input.subject.trim() ||
    !input.html.trim() ||
    !input.text.trim()
  ) {
    return {
      success: false,
      reason: "Email details are incomplete.",
    };
  }

  try {
    const resend = new Resend(apiKey);

    const { data, error } = await resend.emails.send({
      from,
      to: input.to.trim(),
      subject: input.subject.trim(),
      html: input.html,
      text: input.text,
    });

    if (error || !data?.id) {
      console.error("Resend email delivery error:", error);

      return {
        success: false,
        reason: "The email provider could not accept the message.",
      };
    }

    return {
      success: true,
      messageId: data.id,
    };
  } catch (error) {
    console.error("Resend email request failed:", error);

    return {
      success: false,
      reason: "Unable to connect to the email provider.",
    };
  }
}
