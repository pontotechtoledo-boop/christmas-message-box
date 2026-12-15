import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { sendPixReminders } from "@/lib/pix-reminder.server";

export const Route = createFileRoute("/api/public/jobs/pix-reminders")({
  staticData: { sitemap: false },
  server: { handlers: { POST: async ({ request }) => {
    const authFailure = await authenticateCronRequest(request);
    if (authFailure) return authFailure;
    try { return Response.json({ success: true, ...(await sendPixReminders()) }); }
    catch (error) { console.error("pix reminders error", error); return Response.json({ success: false }, { status: 500 }); }
  } } },
});
