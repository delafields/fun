import { loadCouple, saveCouple } from "@/lib/store";
import { nanoid } from "nanoid";

export async function POST(req: Request) {
  const { code, categoryId, itemId, pickedBy } = await req.json();

  if (!code || !categoryId || !itemId || !pickedBy) {
    return Response.json({ error: "Missing required fields" }, { status: 400 });
  }

  const data = await loadCouple(req, code);
  if (data instanceof Response) return data;

  const category = data.categories.find((c) => c.id === categoryId);

  if (!category) {
    return Response.json({ error: "Category not found" }, { status: 404 });
  }

  if (category.currentTurn !== pickedBy) {
    return Response.json({ error: "Not your turn!" }, { status: 403 });
  }

  const itemIndex = category.items.findIndex((i) => i.id === itemId);
  if (itemIndex === -1) {
    return Response.json({ error: "Item not found" }, { status: 404 });
  }

  const [item] = category.items.splice(itemIndex, 1);

  category.history.unshift({
    id: nanoid(8),
    itemText: item.text,
    pickedBy,
    pickedAt: new Date().toISOString(),
  });

  // Update streak: track whose items keep getting picked
  const itemOwner = item.addedBy;
  if (!category.streak) {
    category.streak = { by: itemOwner, count: 1 };
  } else if (category.streak.by === itemOwner) {
    category.streak.count++;
  } else {
    category.streak = { by: itemOwner, count: 1 };
  }

  // Flip the turn
  category.currentTurn = pickedBy === "creator" ? "partner" : "creator";
  data.version++;

  await saveCouple(data);

  return Response.json({ success: true, newTurn: category.currentTurn });
}
