import { deleteSession } from "@/lib/auth/session";

export async function POST(request: Request) {
  try {
    const requestUrl = new URL(request.url);
    const requestedDestination = requestUrl.searchParams.get("next");
    const isAppLogout = requestedDestination === "/app/login";

    await deleteSession(isAppLogout ? "APP" : "WEB");

    const destination = isAppLogout ? "/app/login" : "/login";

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
