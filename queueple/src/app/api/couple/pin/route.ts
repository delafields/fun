import { loadCouple, saveCouple } from "@/lib/store";

// GET: Retrieve PIN for an authenticated session
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");

  if (!code) {
    return Response.json({ error: "Code is required" }, { status: 400 });
  }

  const data = await loadCouple(req, code);
  if (data instanceof Response) return data;


  return Response.json({ pin: data.pin || null });
}

// PUT: Set or update PIN
export async function PUT(req: Request) {
  const { code, pin } = await req.json();

  if (!code || !pin || !/^\d{4}$/.test(pin)) {
    return Response.json({ error: "Code and a 4-digit PIN are required" }, { status: 400 });
  }

  const data = await loadCouple(req, code);
  if (data instanceof Response) return data;

  data.pin = pin;
  data.version++;

  await saveCouple(data);

  return Response.json({ success: true });
}
