import { supabase } from './supabase';

// Send email using Supabase Edge Function
export const sendEmailWithSupabase = async (
  to: string,
  toName: string,
  subject: string,
  body: string
) => {
  try {
    const { data, error } = await supabase.functions.invoke('send-email', {
      body: {
        to,
        toName,
        subject,
        body
      }
    });

    if (error) {
      console.error('Supabase email send failed:', error);
      return { success: false, error: error.message };
    }

    return { success: true, messageId: data?.messageId };
  } catch (error) {
    console.error('Supabase email send error:', error);
    return { success: false, error: error };
  }
};

// Fallback to console logging if Supabase not configured
export const sendEmailNotification = async (
  to: string,
  toName: string,
  subject: string,
  body: string
) => {
  try {
    const result = await sendEmailWithSupabase(to, toName, subject, body);
    if (result.success) {
      return { success: true, messageId: result.messageId };
    } else {
      console.warn("Supabase email failed, logging to console instead");
      console.log(`
╔════════════════════════════════════════════════════════════╗
║                    EMAIL NOTIFICATION                       ║
╠════════════════════════════════════════════════════════════╣
║  To: ${toName} <${to}>
║  Subject: ${subject}
║────────────────────────────────────────────────────────────║
║  ${body}
╚════════════════════════════════════════════════════════════╝
      `);
      return { success: false, fallback: true };
    }
  } catch (error) {
    console.warn("Email sending failed, logging to console instead");
    console.log(`
╔════════════════════════════════════════════════════════════╗
║                    EMAIL NOTIFICATION                       ║
╠════════════════════════════════════════════════════════════╣
║  To: ${toName} <${to}>
║  Subject: ${subject}
║────────────────────────────────────────────────────────────║
║  ${body}
╚════════════════════════════════════════════════════════════╝
    `);
    return { success: false, fallback: true, error };
  }
};