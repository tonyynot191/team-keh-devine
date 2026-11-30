import { deleteSession } from "@/lib/auth/session";

export async function POST(request: Request) {
  try {
    await deleteSession();

    return new Response(null, {
      status: 303,
      headers: {
        Location: new URL("/login", request.url).toString(),
        "Cache-Control": "no-store, private",
      },
    });
  } catch (error) {
    console.error("Logout error:", error);

    return Response.json(
      {
        success: false,
        message: "Logout could not be completed.",
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store, private",
        },
      }
    );
  }
}