import { getApiToken, getCurrentSession, resolvePhpEndpoint } from "@/lib/php-api";
import { getUserRole } from "@/lib/session";

export async function GET(request: Request) {
  const apiUrl = resolvePhpEndpoint("PHP_SOCIAL_API_URL", "social.php");
  const apiToken = getApiToken();

  if (!apiUrl || !apiToken) {
    return Response.json(
      { error: "Social API is not configured. Check .env.local." },
      { status: 500 },
    );
  }

  const session = await getCurrentSession();
  const role = getUserRole(session);
  const username = session?.username ?? "";

  try {
    const incoming = new URL(request.url);
    const module = incoming.searchParams.get("module") ?? "";

    const url = new URL(apiUrl);
    if (username) url.searchParams.set("username", username);
    url.searchParams.set("role", role);
    if (module) url.searchParams.set("module", module);

    const response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${apiToken}` },
      cache: "no-store",
    });

    const data = await response.json().catch(() => ({ error: "Invalid response from Social PHP API." }));
    return Response.json(data, { status: response.status });
  } catch (error) {
    console.error("Could not reach PHP social API:", error);
    return Response.json(
      { error: "Could not reach XAMPP Social API. Make sure Apache and MySQL are running." },
      { status: 502 },
    );
  }
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ error: "Please log in first." }, { status: 401 });
  }

  const apiUrl = resolvePhpEndpoint("PHP_SOCIAL_API_URL", "social.php");
  const apiToken = getApiToken();
  if (!apiUrl || !apiToken) {
    return Response.json({ error: "Social API is not configured." }, { status: 500 });
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (typeof parsed !== "object" || parsed === null) {
      return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const role = getUserRole(session);

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...body,
        username: session.username,
        role,
      }),
      cache: "no-store",
    });

    const data = await response.json().catch(() => ({ error: "Invalid response from Social PHP API." }));
    return Response.json(data, { status: response.status });
  } catch (error) {
    console.error("Could not reach PHP social API:", error);
    return Response.json({ error: "Social service is unavailable." }, { status: 502 });
  }
}
