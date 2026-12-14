// Internship Compass — Scheduled Email Alert Dispatcher (Supabase Edge Function)
// Runtime: Deno (Supabase Edge Functions)
//
// Status: READY BUT INACTIVE ($0 / no provider configured yet).
// Required Edge Function secrets (never commit keys to Git):
//   - RESEND_API_KEY      (email provider API key)
//   - ALERT_FROM_EMAIL    (verified sender domain / from address, e.g. alerts@yourdomain.org)
//   - ALERT_CRON_SECRET   (bearer token required to authorise scheduled/admin invocation)
//
// Behaviour when provider env is missing:
//   - Logs and returns exact message: "email provider not configured"
//   - Does NOT mark any notifications as emailed
//   - Makes zero external provider requests

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface PendingNotificationRow {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: 'deadline_reminder' | 'saved_search' | null;
  emailed_at: string | null;
}

interface ProfilePreferenceRow {
  id: string;
  email: string | null;
  full_name: string | null;
  preferences: Record<string, unknown> | null;
}

interface NotificationPrefsShape {
  pauseAll?: boolean;
  deadlineRemindersEnabled?: boolean;
  savedSearchAlertsEnabled?: boolean;
  emailAlertsOptIn?: boolean;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i += 1) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

function isUserOptedInForEmail(
  prefsObj: Record<string, unknown> | null,
  notifType: 'deadline_reminder' | 'saved_search' | null
): boolean {
  if (!prefsObj || typeof prefsObj !== 'object') return false;
  const rawNotifPrefs = prefsObj.notificationPreferences;
  if (!rawNotifPrefs || typeof rawNotifPrefs !== 'object' || Array.isArray(rawNotifPrefs)) {
    return false;
  }
  const np = rawNotifPrefs as NotificationPrefsShape;
  if (np.pauseAll === true) return false;
  if (np.emailAlertsOptIn !== true) return false;
  if (notifType === 'deadline_reminder' && np.deadlineRemindersEnabled === false) return false;
  if (notifType === 'saved_search' && np.savedSearchAlertsEnabled === false) return false;
  return true;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== 'POST' && req.method !== 'GET') {
    return Response.json({ ok: false, error: 'Method not allowed' }, { status: 405 });
  }

  // 1. Read email provider credentials from Edge Function environment/secrets ONLY
  const resendApiKey = (Deno.env.get('RESEND_API_KEY') || '').trim();
  const alertFromEmail = (Deno.env.get('ALERT_FROM_EMAIL') || '').trim();

  if (!resendApiKey || !alertFromEmail) {
    console.log('email provider not configured');
    return Response.json(
      {
        ok: true,
        status: 'inactive',
        message: 'email provider not configured',
        missing: [
          !resendApiKey ? 'RESEND_API_KEY' : null,
          !alertFromEmail ? 'ALERT_FROM_EMAIL' : null,
        ].filter(Boolean),
        sent: 0,
      },
      { status: 200 }
    );
  }

  // 2. Require configured server-to-server cron bearer token before reading/sending user emails
  const expectedCronSecret = (Deno.env.get('ALERT_CRON_SECRET') || '').trim();
  const authHeader = (req.headers.get('authorization') || '').trim();
  const providedToken = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';

  if (!expectedCronSecret || !providedToken || !constantTimeEquals(providedToken, expectedCronSecret)) {
    return Response.json({ ok: false, error: 'Unauthorised' }, { status: 401 });
  }

  // 3. Connect to Supabase inside Edge Function runtime using platform-injected secrets
  const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').trim();
  const serviceKey = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '').trim();
  if (!supabaseUrl || !serviceKey) {
    return Response.json(
      { ok: false, error: 'Supabase runtime environment is not configured.' },
      { status: 500 }
    );
  }

  const adminClient = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 4. Fetch pending unsent notifications (never touch notifications if email is not delivered)
  const { data: pendingRows, error: pendingErr } = await adminClient
    .from('notifications')
    .select('id, user_id, title, body, type, emailed_at')
    .is('emailed_at', null)
    .order('created_at', { ascending: true })
    .limit(100);

  if (pendingErr) {
    return Response.json({ ok: false, error: pendingErr.message }, { status: 500 });
  }

  const pending = (pendingRows || []) as PendingNotificationRow[];
  if (pending.length === 0) {
    return Response.json({ ok: true, status: 'idle', sent: 0, skipped: 0 }, { status: 200 });
  }

  const userIds = Array.from(new Set(pending.map((row) => row.user_id)));
  const { data: profileRows, error: profileErr } = await adminClient
    .from('profiles')
    .select('id, email, full_name, preferences')
    .in('id', userIds);

  if (profileErr) {
    return Response.json({ ok: false, error: profileErr.message }, { status: 500 });
  }

  const profileMap = new Map<string, ProfilePreferenceRow>();
  for (const row of (profileRows || []) as ProfilePreferenceRow[]) {
    profileMap.set(row.id, row);
  }

  let sentCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  for (const notif of pending) {
    const profile = profileMap.get(notif.user_id);
    const recipientEmail = (profile?.email || '').trim();
    if (!recipientEmail || !isUserOptedInForEmail(profile?.preferences || null, notif.type)) {
      skippedCount += 1;
      continue;
    }

    const safeTitle = escapeHtml(notif.title);
    const safeBody = escapeHtml(notif.body);

    const providerRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: alertFromEmail,
        to: [recipientEmail],
        subject: `Internship Compass: ${notif.title}`,
        text: `${notif.title}\n\n${notif.body}\n\nManage your alert preferences inside Internship Compass.`,
        html: `<div style="font-family:Inter,Arial,sans-serif;color:#252B27;line-height:1.5">
          <h2 style="color:#214C3A;margin:0 0 12px">${safeTitle}</h2>
          <p style="margin:0 0 16px">${safeBody}</p>
          <p style="font-size:12px;color:#737B74">Manage your alert preferences inside Internship Compass.</p>
        </div>`,
      }),
    });

    if (!providerRes.ok) {
      failedCount += 1;
      continue;
    }

    // Mark emailed_at ONLY after confirmed provider acceptance
    const { error: markErr } = await adminClient
      .from('notifications')
      .update({ emailed_at: new Date().toISOString() })
      .eq('id', notif.id)
      .is('emailed_at', null);

    if (markErr) {
      failedCount += 1;
    } else {
      sentCount += 1;
    }
  }

  return Response.json(
    {
      ok: true,
      status: 'processed',
      sent: sentCount,
      skipped: skippedCount,
      failed: failedCount,
    },
    { status: 200 }
  );
});
