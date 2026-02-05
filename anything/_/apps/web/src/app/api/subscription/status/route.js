import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Get subscription status
export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    const rows = await sql`
      SELECT subscription_status, swipes_today, last_swipe_reset
      FROM auth_users
      WHERE id = ${userId}
    `;

    if (rows.length === 0) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const user = rows[0];
    const now = new Date();
    const lastReset = new Date(user.last_swipe_reset);
    const hoursSinceReset = (now - lastReset) / (1000 * 60 * 60);

    // Calculate remaining swipes
    let swipesRemaining = null;
    if (user.subscription_status === "free") {
      if (hoursSinceReset >= 24) {
        swipesRemaining = 20;
      } else {
        swipesRemaining = Math.max(0, 20 - user.swipes_today);
      }
    }

    return Response.json({
      subscription_status: user.subscription_status,
      is_premium: user.subscription_status === "premium",
      swipes_remaining: swipesRemaining,
      swipes_today: user.swipes_today,
    });
  } catch (err) {
    console.error("GET /api/subscription/status error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// Update subscription status (for testing - in production this would be handled by payment provider)
export async function POST(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await request.json();
    const { subscription_status } = body;

    if (!["free", "premium"].includes(subscription_status)) {
      return Response.json(
        { error: "Invalid subscription status" },
        { status: 400 },
      );
    }

    await sql`
      UPDATE auth_users
      SET subscription_status = ${subscription_status}
      WHERE id = ${userId}
    `;

    return Response.json({ success: true, subscription_status });
  } catch (err) {
    console.error("POST /api/subscription/status error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
