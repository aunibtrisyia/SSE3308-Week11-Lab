
import { drizzle } from "drizzle-orm/d1";
import { eq } from "drizzle-orm";
import { students } from "./schema.js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function jsonResponse(data, status = 200) {
  return Response.json(data, {
    status,
    headers: corsHeaders
  });
}

export default {
  async fetch(request, env) {
    // Handle CORS preflight requests
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders
      });
    }

    try {
      const db = drizzle(env.DB);
      const url = new URL(request.url);

      // GET: Read all students
      if (request.method === "GET") {
        const data = await db.select().from(students);
        return jsonResponse(data);
      }

      // POST: Add a student
      if (request.method === "POST") {
        const data = await request.json();

        if (!data.name?.trim() || !data.email?.trim() || !data.course?.trim()) {
          return jsonResponse(
            { error: "Name, email and course are required" },
            400
          );
        }

        await db.insert(students).values({
          name: data.name.trim(),
          email: data.email.trim(),
          course: data.course.trim()
        });

        return jsonResponse({ message: "Student added" }, 201);
      }

      // PUT: Update a student
      if (request.method === "PUT") {
        const id = Number(url.searchParams.get("id"));
        const data = await request.json();

        if (!Number.isInteger(id) || id < 1) {
          return jsonResponse(
            { error: "A valid student ID is required" },
            400
          );
        }

        if (!data.name?.trim() || !data.email?.trim() || !data.course?.trim()) {
          return jsonResponse(
            { error: "Name, email and course are required" },
            400
          );
        }

        await db.update(students)
          .set({
            name: data.name.trim(),
            email: data.email.trim(),
            course: data.course.trim()
          })
          .where(eq(students.id, id));

        return jsonResponse({ message: "Student updated" });
      }

      // DELETE: Remove a student
      if (request.method === "DELETE") {
        const id = Number(url.searchParams.get("id"));

        if (!Number.isInteger(id) || id < 1) {
          return jsonResponse(
            { error: "A valid student ID is required" },
            400
          );
        }

        await db.delete(students)
          .where(eq(students.id, id));

        return jsonResponse({ message: "Student deleted" });
      }

      return jsonResponse(
        { error: "Method not allowed" },
        405
      );

    } catch (error) {
      console.error("API Error:", error);

      return jsonResponse(
        { error: "An internal server error occurred" },
        500
      );
    }
  }
};
