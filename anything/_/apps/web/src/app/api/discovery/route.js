import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Get next profile to show in discovery feed
export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    // Check subscription status and swipe limit
    const userRows = await sql`
      SELECT subscription_status, swipes_today, last_swipe_reset
      FROM auth_users
      WHERE id = ${userId}
    `;

    if (userRows.length === 0) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const user = userRows[0];
    const now = new Date();
    const lastReset = new Date(user.last_swipe_reset);
    const hoursSinceReset = (now - lastReset) / (1000 * 60 * 60);

    // Reset swipes if more than 24 hours have passed
    if (hoursSinceReset >= 24) {
      await sql`
        UPDATE auth_users
        SET swipes_today = 0, last_swipe_reset = NOW()
        WHERE id = ${userId}
      `;
      user.swipes_today = 0;
    }

    // Check if user has reached swipe limit (free users only)
    if (user.subscription_status === "free" && user.swipes_today >= 20) {
      return Response.json(
        {
          error: "Daily swipe limit reached",
          limitReached: true,
        },
        { status: 403 },
      );
    }

    // Get profiles the user hasn't liked yet
    const profiles = await sql`
      SELECT 
        up.id,
        up.user_id,
        up.name,
        up.age,
        up.city,
        up.bio,
        up.photo_1,
        up.photo_2,
        up.photo_3,
        up.photo_4,
        up.audio_intro
      FROM user_profiles up
      WHERE up.user_id != ${userId}
        AND up.user_id NOT IN (
          SELECT to_user_id FROM likes WHERE from_user_id = ${userId}
        )
      ORDER BY RANDOM()
      LIMIT 1
    `;

    if (profiles.length === 0) {
      return Response.json({
        profile: null,
        message: "No more profiles available",
      });
    }

    return Response.json({ profile: profiles[0] });
  } catch (err) {
    console.error("GET /api/discovery error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
