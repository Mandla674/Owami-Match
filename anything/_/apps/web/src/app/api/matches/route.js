import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Get all matches for the current user
export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    const matches = await sql`
      SELECT 
        m.id as match_id,
        m.created_at as matched_at,
        CASE 
          WHEN m.user_1_id = ${userId} THEN m.user_2_id
          ELSE m.user_1_id
        END as other_user_id,
        up.name,
        up.age,
        up.city,
        up.photo_1,
        (
          SELECT content 
          FROM messages 
          WHERE match_id = m.id 
          ORDER BY created_at DESC 
          LIMIT 1
        ) as last_message,
        (
          SELECT created_at 
          FROM messages 
          WHERE match_id = m.id 
          ORDER BY created_at DESC 
          LIMIT 1
        ) as last_message_at
      FROM matches m
      JOIN user_profiles up ON (
        CASE 
          WHEN m.user_1_id = ${userId} THEN m.user_2_id
          ELSE m.user_1_id
        END = up.user_id
      )
      WHERE m.user_1_id = ${userId} OR m.user_2_id = ${userId}
      ORDER BY 
        CASE 
          WHEN last_message_at IS NOT NULL THEN last_message_at
          ELSE m.created_at
        END DESC
    `;

    return Response.json({ matches });
  } catch (err) {
    console.error("GET /api/matches error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
