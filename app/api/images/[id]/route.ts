import { getImage } from "@/lib/storage";

// Uploaded product photos. Ids are random and never reused, so cache forever.
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const img = await getImage((await params).id);
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img.data), {
    headers: {
      "Content-Type": img.content_type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
