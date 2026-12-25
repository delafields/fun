import { countBadPin, loadCouple, pinIsLocked } from "@/lib/store";

export async function POST(req: Request) {
  const { code, pin, role } = await req.json();

  if (!code || !pin || !role) {
    return Response.json({ error: "Code, PIN, and role are required" }, { status: 400 });
  }

  if (!["creator", "partner"].includes(role)) {
    return Response.json({ error: "Invalid role" }, { status: 400 });
  }

  const data = await loadCouple(req, code);
  if (data instanceof Response) return data;

  if (!data.pin) {
    return Response.json({ error: "No PIN set. Set one from settings first." }, { status: 400 });
  }

  if (await pinIsLocked(code)) {
    return Response.json({ error: "Too many wrong PINs. Wait 15 minutes." }, { status: 429 });
  }

  if (data.pin !== pin) {
    await countBadPin(code);
    return Response.json({ error: "Incorrect PIN" }, { status: 403 });
  }

  // Verify the role has a member
  const member = role === "creator" ? data.members.creator : data.members.partner;
  if (!member) {
    return Response.json({ error: "No member found for that role" }, { status: 400 });
  }

  return Response.json({ success: true, name: member.name, emoji: member.emoji });
}
