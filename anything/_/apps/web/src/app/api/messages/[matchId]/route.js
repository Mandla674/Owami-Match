import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Get messages for a specific match
export async function GET(request, { params }) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const { matchId } = params;

    // Verify user is part of this match
    const matchCheck = await sql`
      SELECT * FROM matches
      WHERE id = ${matchId}
        AND (user_1_id = ${userId} OR user_2_id = ${userId})
    `;

    if (matchCheck.length === 0) {
      return Response.json(
        { error: "Match not found or unauthorized" },
        { status: 404 },
      );
    }

    const messages = await sql`
      SELECT 
        m.id,
        m.content,
        m.sender_id,
        m.created_at,
        up.name as sender_name
      FROM messages m
      JOIN user_profiles up ON m.sender_id = up.user_id
      WHERE m.match_id = ${matchId}
      ORDER BY m.created_at ASC
    `;

    return Response.json({ messages });
  } catch (err) {
    console.error("GET /api/messages/[matchId] error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// Send a message
export async function POST(request, { params }) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const { matchId } = params;
    const body = await request.json();
    const { content } = body;

    if (!content || content.trim().length === 0) {
      return Response.json(
        { error: "Message content is required" },
        { status: 400 },
      );
    }

    // Verify user is part of this match
    const matchCheck = await sql`
      SELECT * FROM matches
      WHERE id = ${matchId}
        AND (user_1_id = ${userId} OR user_2_id = ${userId})
    `;

    if (matchCheck.length === 0) {
      return Response.json(
        { error: "Match not found or unauthorized" },
        { status: 404 },
      );
    }

    const result = await sql`
      INSERT INTO messages (match_id, sender_id, content)
      VALUES (${matchId}, ${userId}, ${content.trim()})
      RETURNING *
    `;

    return Response.json({ message: result[0] });
  } catch (err) {
    console.error("POST /api/messages/[matchId] error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
