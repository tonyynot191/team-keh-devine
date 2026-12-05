import { deleteSession } from "@/lib/auth/session";

export async function POST(request: Request) {
  try {
    await deleteSession();

    const requestUrl = new URL(request.url);
    const requestedDestination = requestUrl.searchParams.get("next");

    // Only allow the two intended login destinations.
    const destination =
      requestedDestination === "/app/login"
        ? "/app/login"
        : "/login";

    return new Response(null, {
      status: 303,
      headers: {
        Location: new URL(destination, request.url).toString(),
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