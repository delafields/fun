import { createCouple, keepCouple, loadCouple } from "@/lib/store";
import { generateCode } from "@/lib/utils";
import { DEFAULT_CATEGORIES } from "@/lib/constants";
import { nanoid } from "nanoid";
import { CoupleData } from "@/lib/types";

// POST: Create a new couple
export async function POST(req: Request) {
  const { name, emoji, pin } = await req.json();

  if (!name?.trim() || !emoji) {
    return Response.json({ error: "Name and emoji are required" }, { status: 400 });
  }

  if (!pin || !/^\d{4}$/.test(pin)) {
    return Response.json({ error: "A 4-digit PIN is required" }, { status: 400 });
  }

  const data: CoupleData = {
    code: generateCode(),
    pin,
    version: 1,
    createdAt: new Date().toISOString(),
    members: {
      creator: {
        id: "creator",
        name: name.trim(),
        emoji,
        joinedAt: new Date().toISOString(),
      },
      partner: null,
    },
    categories: DEFAULT_CATEGORIES.map((cat) => ({
      id: nanoid(8),
      name: cat.name,
      icon: cat.icon,
      isDefault: true,
      currentTurn: "creator" as const,
      streak: { by: "creator", count: 0 },
      items: [],
      history: [],
    })),
  };

  // Two couples can get the same random code, so try again when it is taken
  for (let attempt = 0; attempt < 10; attempt++) {
    if (await createCouple(data)) return Response.json({ code: data.code });
    data.code = generateCode();
  }
  return Response.json({ error: "Could not generate unique code" }, { status: 500 });
}

// GET: Fetch couple data
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");

  if (!code) {
    return Response.json({ error: "Code is required" }, { status: 400 });
  }

  const data = await loadCouple(req, code);
  if (data instanceof Response) return data;

  // Lists from older versions had an expiry date. Remove it.
  await keepCouple(code);

  // Never expose PIN in the general GET response
  const { pin: _pin, ...safeData } = data;
  return Response.json(safeData);
}
