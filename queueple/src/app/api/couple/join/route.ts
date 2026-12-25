import { loadCouple, saveCouple } from "@/lib/store";

export async function POST(req: Request) {
  const { code, name, emoji } = await req.json();

  if (!code || !name?.trim() || !emoji) {
    return Response.json({ error: "Code, name, and emoji are required" }, { status: 400 });
  }

  const data = await loadCouple(req, code);
  if (data instanceof Response) return data;


  if (data.members.partner) {
    return Response.json({ error: "This couple already has two members" }, { status: 409 });
  }

  data.members.partner = {
    id: "partner",
    name: name.trim(),
    emoji,
    joinedAt: new Date().toISOString(),
  };
  data.version++;

  await saveCouple(data);

  return Response.json({ success: true });
}
