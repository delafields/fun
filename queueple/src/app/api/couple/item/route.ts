import { loadCouple, saveCouple } from "@/lib/store";
import { nanoid } from "nanoid";

// POST: Add item to a category
export async function POST(req: Request) {
  const { code, categoryId, text, note, addedBy } = await req.json();

  if (!code || !categoryId || !text?.trim() || !addedBy) {
    return Response.json({ error: "Missing required fields" }, { status: 400 });
  }

  const data = await loadCouple(req, code);
  if (data instanceof Response) return data;

  const category = data.categories.find((c) => c.id === categoryId);

  if (!category) {
    return Response.json({ error: "Category not found" }, { status: 404 });
  }

  category.items.push({
    id: nanoid(8),
    text: text.trim(),
    addedBy,
    addedAt: new Date().toISOString(),
    ...(note?.trim() ? { note: note.trim() } : {}),
  });
  data.version++;

  await saveCouple(data);

  return Response.json({ success: true });
}

// DELETE: Remove item from a category
export async function DELETE(req: Request) {
  const { code, categoryId, itemId } = await req.json();

  if (!code || !categoryId || !itemId) {
    return Response.json({ error: "Missing required fields" }, { status: 400 });
  }

  const data = await loadCouple(req, code);
  if (data instanceof Response) return data;

  const category = data.categories.find((c) => c.id === categoryId);

  if (!category) {
    return Response.json({ error: "Category not found" }, { status: 404 });
  }

  const itemIndex = category.items.findIndex((i) => i.id === itemId);
  if (itemIndex === -1) {
    return Response.json({ error: "Item not found" }, { status: 404 });
  }

  category.items.splice(itemIndex, 1);
  data.version++;

  await saveCouple(data);

  return Response.json({ success: true });
}
