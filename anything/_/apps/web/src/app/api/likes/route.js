import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Create a like and check for match
export async function POST(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await request.json();
    const { to_user_id } = body;

    if (!to_user_id) {
      return Response.json(
        { error: "to_user_id is required" },
        { status: 400 },
      );
    }

    // Increment swipe count
    await sql`
      UPDATE auth_users
      SET swipes_today = swipes_today + 1
      WHERE id = ${userId}
    `;

    // Create the like
    const likeResult = await sql`
      INSERT INTO likes (from_user_id, to_user_id)
      VALUES (${userId}, ${to_user_id})
      ON CONFLICT (from_user_id, to_user_id) DO NOTHING
      RETURNING *
    `;

    // Check if the other user has also liked this user
    const mutualLike = await sql`
      SELECT * FROM likes
      WHERE from_user_id = ${to_user_id} AND to_user_id = ${userId}
    `;

    let match = null;
    if (mutualLike.length > 0) {
      // Create a match
      const user1 = Math.min(userId, to_user_id);
      const user2 = Math.max(userId, to_user_id);

      const matchResult = await sql`
        INSERT INTO matches (user_1_id, user_2_id)
        VALUES (${user1}, ${user2})
        ON CONFLICT (user_1_id, user_2_id) DO NOTHING
        RETURNING *
      `;

      if (matchResult.length > 0) {
        match = matchResult[0];
      }
    }

    return Response.json({
      like: likeResult[0],
      match: match,
      isMatch: match !== null,
    });
  } catch (err) {
    console.error("POST /api/likes error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// Pass on a profile (increment swipe count without liking)
export async function PUT(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    // Increment swipe count
    await sql`
      UPDATE auth_users
      SET swipes_today = swipes_today + 1
      WHERE id = ${userId}
    `;

    return Response.json({ success: true });
  } catch (err) {
    console.error("PUT /api/likes error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
