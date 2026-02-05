import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Get current user's profile
export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const rows = await sql`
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
        up.audio_intro,
        up.created_at,
        up.updated_at
      FROM user_profiles up
      WHERE up.user_id = ${userId}
      LIMIT 1
    `;

    const profile = rows?.[0] || null;
    return Response.json({ profile });
  } catch (err) {
    console.error("GET /api/profile error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// Create or update user profile
export async function PUT(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await request.json();
    const {
      name,
      age,
      city,
      bio,
      photo_1,
      photo_2,
      photo_3,
      photo_4,
      audio_intro,
    } = body || {};

    // Check if profile exists
    const existing = await sql`
      SELECT id FROM user_profiles WHERE user_id = ${userId} LIMIT 1
    `;

    if (existing.length === 0) {
      // Create new profile
      if (!name || !age || !city) {
        return Response.json(
          { error: "Name, age, and city are required" },
          { status: 400 },
        );
      }

      const result = await sql`
        INSERT INTO user_profiles (user_id, name, age, city, bio, photo_1, photo_2, photo_3, photo_4, audio_intro)
        VALUES (${userId}, ${name}, ${age}, ${city}, ${bio || null}, ${photo_1 || null}, ${photo_2 || null}, ${photo_3 || null}, ${photo_4 || null}, ${audio_intro || null})
        RETURNING *
      `;

      return Response.json({ profile: result[0] });
    } else {
      // Update existing profile
      const setClauses = [];
      const values = [];
      let paramCount = 1;

      if (name !== undefined) {
        setClauses.push(`name = $${paramCount++}`);
        values.push(name);
      }
      if (age !== undefined) {
        setClauses.push(`age = $${paramCount++}`);
        values.push(age);
      }
      if (city !== undefined) {
        setClauses.push(`city = $${paramCount++}`);
        values.push(city);
      }
      if (bio !== undefined) {
        setClauses.push(`bio = $${paramCount++}`);
        values.push(bio);
      }
      if (photo_1 !== undefined) {
        setClauses.push(`photo_1 = $${paramCount++}`);
        values.push(photo_1);
      }
      if (photo_2 !== undefined) {
        setClauses.push(`photo_2 = $${paramCount++}`);
        values.push(photo_2);
      }
      if (photo_3 !== undefined) {
        setClauses.push(`photo_3 = $${paramCount++}`);
        values.push(photo_3);
      }
      if (photo_4 !== undefined) {
        setClauses.push(`photo_4 = $${paramCount++}`);
        values.push(photo_4);
      }
      if (audio_intro !== undefined) {
        setClauses.push(`audio_intro = $${paramCount++}`);
        values.push(audio_intro);
      }

      setClauses.push(`updated_at = NOW()`);

      if (setClauses.length === 1) {
        return Response.json(
          { error: "No valid fields to update" },
          { status: 400 },
        );
      }

      const query = `
        UPDATE user_profiles 
        SET ${setClauses.join(", ")} 
        WHERE user_id = $${paramCount}
        RETURNING *
      `;

      const result = await sql(query, [...values, userId]);
      return Response.json({ profile: result[0] });
    }
  } catch (err) {
    console.error("PUT /api/profile error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
