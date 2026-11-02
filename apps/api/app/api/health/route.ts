import { createDb } from "@fizzranked/db";
import { sql } from "drizzle-orm";

export async function GET() {
  try {
    const db = createDb();
    const rows = await db.execute(
      sql`select current_database() as db, current_user as role`,
    );
    return Response.json({
      ok: true,
      service: "fizzranked-api",
      database: rows,
      r2Buckets: {
        media: process.env.R2_BUCKET_MEDIA ?? null,
        exports: process.env.R2_BUCKET_EXPORTS ?? null,
      },
      emailFrom: process.env.AUTH_EMAIL_FROM ?? null,
    });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
