import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Resend } from "resend";

export async function sendRegistrationEmail(
  email: string,
  code: string,
  purpose: "registration" | "recovery" | "setup" = "registration",
) {
  const setup = purpose === "setup";
  const reset = purpose === "recovery";
  const from = process.env.RESEND_FROM?.trim();
  const key = process.env.RESEND_API_KEY?.trim();
  if (!from || !key)
    return "Set RESEND_FROM and RESEND_API_KEY in .env.local and restart Next.js.";
  const logo = await readFile(
    join(process.cwd(), "public", "logos", "burneeys-transparent.png"),
  ).catch(() => null);
  const text = setup
    ? `Your Burneeys password setup code is ${code}. It expires in five minutes. Never share it. Ignore this message if you did not request it.`
    : reset
      ? `Your Burneeys password reset code is ${code}. It expires in five minutes. Never share it. Ignore this message if you did not request it.`
      : `Your Burneeys verification code is ${code}. Enter it on the signup screen within five minutes. Never share this code. If you didn't request it, ignore this email.`;
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#f6f7fc;font-family:Arial,sans-serif;color:#0a0e25">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 12px">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:white;border-radius:20px">
 <tr><td style="background:#090d24;color:white;padding:24px 30px;border-radius:20px 20px 0 0;border-bottom:5px solid #2563ff;font-size:21px;font-weight:bold">
 ${logo ? '<img src="cid:burneeys" width="158" style="display:block;height:auto;color:white" alt="BURNEEYS">' : "BURNEEYS"}
 </td></tr><tr><td style="padding:32px 28px">
 <h1 style="font-size:27px;margin:0 0 14px;letter-spacing:-1px">${setup ? "Set your password" : reset ? "Reset your password" : "Verify your email"}</h1>
 <p style="font-size:16px;line-height:24px;margin:0">${setup ? "Enter this code in Security to set a password for your Burneeys account." : reset ? "Enter this code on the Burneeys password recovery screen to choose a new password." : "Enter this code on the Burneeys signup screen to finish creating your account."}</p>
 <div style="margin:24px 0 12px;padding:20px 0;text-align:center;background:#eff4ff;color:#164bd9;border-radius:12px;font:bold 33px monospace;letter-spacing:6px">${code}</div>
 <p style="font-size:14px;text-align:center;color:#45506a;margin:0 0 28px">This code expires in <b>5 minutes</b>.</p>
 <p style="border-top:1px solid #e2e6ee;padding-top:20px;color:#515973;font-size:14px;line-height:21px;margin:0">Never share this code. If you didn’t request it, you can ignore this email.</p>
 </td></tr></table></td></tr></table></body></html>`;
  const { data, error } = await new Resend(key).emails.send({
    from,
    to: [email],
    subject: setup
      ? "Set your Burneeys password"
      : reset
        ? "Reset your Burneeys password"
        : "Verify your Burneeys email",
    text,
    html,
    attachments: logo
      ? [{ filename: "burneeys.png", content: logo, contentId: "burneeys" }]
      : undefined,
  });
  if (error?.statusCode === 403)
    return "Check the sender and use your Resend account email for testing.";
  if (error?.statusCode === 401)
    return "Check the Resend key in .env.local and restart Next.js.";
  if (error || !data?.id)
    return "Email delivery failed. Check Resend and try again.";
  return null;
}
