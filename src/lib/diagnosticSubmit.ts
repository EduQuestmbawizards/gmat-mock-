export interface DiagnosticLeadPayload {
  name: string;
  email: string;
  phone: string;
  totalScaled: number;
  overallPercentile: string;
  quantScaled: number;
  quantCorrect: number;
  quantTotal: number;
  verbalScaled: number;
  verbalCorrect: number;
  verbalTotal: number;
  diScaled: number;
  diCorrect: number;
  diTotal: number;
  totalCorrect: number;
  answeredCount: number;
  totalAccuracy: number;
  timeSpentSeconds: number;
}

export interface DiagnosticSubmitResult {
  supabaseSaved: boolean;
  emailSent: boolean;
  errors: string[];
}

const DEFAULT_BACKEND_URL = 'https://gmat-interviewer-v2.onrender.com';

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = 8000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function submitDiagnosticLead(
  payload: DiagnosticLeadPayload
): Promise<DiagnosticSubmitResult> {
  const errors: string[] = [];
  let supabaseSaved = false;
  let emailSent = false;

  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim().replace(/\/+$/, '');
  const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();
  const supabaseTable = (import.meta.env.VITE_SUPABASE_TABLE as string | undefined)?.trim() || 'diagnostic_leads';

  const backendBaseUrl = (
    (import.meta.env.VITE_BACKEND_API_URL as string | undefined)?.trim() || DEFAULT_BACKEND_URL
  ).replace(/\/+$/, '');

  const supabaseTask = (async () => {
    if (!supabaseUrl || !supabaseAnonKey) {
      errors.push('Supabase env vars (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) are not configured.');
      return;
    }

    try {
      const res = await fetchWithTimeout(`${supabaseUrl}/rest/v1/${supabaseTable}`, {
        method: 'POST',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          total_scaled: payload.totalScaled,
          overall_percentile: payload.overallPercentile,
          quant_scaled: payload.quantScaled,
          quant_correct: payload.quantCorrect,
          quant_total: payload.quantTotal,
          verbal_scaled: payload.verbalScaled,
          verbal_correct: payload.verbalCorrect,
          verbal_total: payload.verbalTotal,
          di_scaled: payload.diScaled,
          di_correct: payload.diCorrect,
          di_total: payload.diTotal,
          total_correct: payload.totalCorrect,
          answered_count: payload.answeredCount,
          total_accuracy: payload.totalAccuracy,
          time_spent_seconds: payload.timeSpentSeconds,
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => res.statusText);
        errors.push(`Supabase error (${res.status}): ${errText}`);
      } else {
        supabaseSaved = true;
      }
    } catch (err) {
      errors.push(`Supabase request failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  })();

  const emailTask = (async () => {
    try {
      const res = await fetchWithTimeout(`${backendBaseUrl}/api/public/diagnostic-lead`, {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          total_scaled: payload.totalScaled,
          quant_scaled: payload.quantScaled,
          verbal_scaled: payload.verbalScaled,
          di_scaled: payload.diScaled,
          total_correct: payload.totalCorrect,
          answered_count: payload.answeredCount,
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => res.statusText);
        errors.push(`SMTP API error (${res.status}): ${errText}`);
      } else {
        const data = await res.json().catch(() => ({}));
        emailSent = Boolean(data?.email_sent);
      }
    } catch (err) {
      errors.push(`SMTP API request failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  })();

  await Promise.all([supabaseTask, emailTask]);

  return { supabaseSaved, emailSent, errors };
}
