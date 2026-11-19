import { createFileRoute } from "@tanstack/react-router";

import { buildIcs, slotsForCalendarId } from "@/lib/school/calendar";

// Публичная ссылка-подписка iCal для Google Calendar: только расписание, без данных учеников.
export const Route = createFileRoute("/api/public/calendar/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const id = params.id.replace(/\.ics$/, "");
        if (!/^[a-z0-9-]{1,32}$/.test(id)) return new Response("Bad request", { status: 400 });
        const found = slotsForCalendarId(id);
        if (!found) return new Response("Not found", { status: 404 });
        return new Response(buildIcs(found.slots, found.name), {
          headers: {
            "Content-Type": "text/calendar; charset=utf-8",
            "Content-Disposition": `inline; filename="${id}.ics"`,
            "Cache-Control": "public, max-age=900",
          },
        });
      },
    },
  },
});
