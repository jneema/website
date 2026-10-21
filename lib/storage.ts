import { randomBytes } from "node:crypto";
import { query } from "./db";

// Product photos. With SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY set they go to a public
// Supabase Storage bucket (SUPABASE_BUCKET, default "product-images", created on first upload)
// and are served from Supabase's CDN. Without them (local dev) they're kept in Postgres and
// served by /api/images/[id].

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const imageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
];

const ext: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

const supabase = () => {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key
    ? { url, key, bucket: process.env.SUPABASE_BUCKET || "product-images" }
    : null;
};

export const usesObjectStorage = () => !!supabase();

const DB_PREFIX = "/api/images/";

async function storageFetch(path: string, init: RequestInit) {
  const s = supabase()!;
  return fetch(`${s.url}/storage/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${s.key}`,
      apikey: s.key,
      ...init.headers,
    },
    cache: "no-store",
  });
}

async function ensureBucket() {
  const s = supabase()!;
  const res = await storageFetch("/bucket", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: s.bucket,
      name: s.bucket,
      public: true,
      allowed_mime_types: imageTypes,
      file_size_limit: MAX_IMAGE_BYTES,
    }),
  });
  // 409/400 "already exists" is fine.
  if (!res.ok && ![400, 409].includes(res.status))
    throw new Error(
      `Couldn't create storage bucket: ${res.status} ${await res.text()}`,
    );
}

async function upload(data: Uint8Array, contentType: string) {
  const s = supabase()!;
  const name = `${randomBytes(12).toString("hex")}.${ext[contentType] ?? "img"}`;
  const put = () =>
    storageFetch(`/object/${s.bucket}/${name}`, {
      method: "POST",
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "max-age=31536000",
      },
      body: data as BodyInit,
    });
  let res = await put();
  if (res.status === 404 || res.status === 400) {
    // Most likely the bucket doesn't exist yet.
    await ensureBucket();
    res = await put();
  }
  if (!res.ok)
    throw new Error(`Photo upload failed: ${res.status} ${await res.text()}`);
  return `${s.url}/storage/v1/object/public/${s.bucket}/${name}`;
}

/** Stores an uploaded photo and returns its URL. */
export async function saveImage(file: File) {
  const data = new Uint8Array(await file.arrayBuffer());
  if (supabase()) return upload(data, file.type);
  const id = randomBytes(12).toString("hex");
  await query(
    `insert into images (id, content_type, data) values ($1, $2, $3)`,
    [id, file.type, data],
  );
  return `${DB_PREFIX}${id}`;
}

/** Removes a photo we stored (no-op for outside links). Never throws: a leftover file is harmless. */
export async function deleteImage(url: string | undefined | null) {
  try {
    if (!url) return;
    if (url.startsWith(DB_PREFIX)) {
      await query(`delete from images where id = $1`, [
        url.slice(DB_PREFIX.length),
      ]);
      return;
    }
    const s = supabase();
    const prefix = s && `${s.url}/storage/v1/object/public/${s.bucket}/`;
    if (prefix && url.startsWith(prefix))
      await storageFetch(`/object/${s.bucket}/${url.slice(prefix.length)}`, {
        method: "DELETE",
      });
  } catch (e) {
    console.error("Couldn't delete image", url, e);
  }
}

export async function getImage(id: string) {
  const [img] = await query<{ content_type: string; data: Uint8Array }>(
    `select content_type, data from images where id = $1`,
    [id],
  );
  return img;
}

/** Photos still kept in Postgres, for the "move to storage" button in admin. */
export async function databaseImageCount() {
  const [row] = await query<{ n: number }>(
    `select count(*)::int as n from products where image like '${DB_PREFIX}%'`,
  );
  return row.n;
}

/** Moves up to `limit` product photos from Postgres to object storage. Returns how many moved. */
export async function moveImagesToStorage(limit = 20) {
  if (!supabase()) return 0;
  const rows = await query<{ slug: string; image: string }>(
    `select slug, image from products where image like '${DB_PREFIX}%' limit $1`,
    [limit],
  );
  let moved = 0;
  for (const r of rows) {
    const img = await getImage(r.image.slice(DB_PREFIX.length));
    if (!img) continue;
    const url = await upload(new Uint8Array(img.data), img.content_type);
    await query(
      `update products set image = $2 where slug = $1 and image = $3`,
      [r.slug, url, r.image],
    );
    await deleteImage(r.image);
    moved++;
  }
  return moved;
}
