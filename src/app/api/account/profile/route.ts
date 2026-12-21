import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { currentUser } from '../../../../lib/auth/session';
import { safePhoto } from '../../../../lib/auth/google';
import { getPrisma } from '../../../../lib/prisma';

const fields = {
  id: true,
  email: true,
  name: true,
  phone: true,
  phoneVerified: true,
  createdAt: true,
  image: true,
  customPhoto: true,
  updatedAt: true,
} as const;
function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
function fail(error: string, status = 400) {
  return reply({ error }, status);
}
function profile(row: {
  id: string;
  email: string | null;
  name: string | null;
  phone: string | null;
  phoneVerified: Date | null;
  createdAt: Date;
  image: string | null;
  customPhoto: string | null;
  updatedAt: Date;
}) {
  return reply({
    name: row.name,
    email: row.email,
    phone: row.phone,
    verified: !!row.phoneVerified,
    joined: row.createdAt,
    photo: row.customPhoto,
    fallback: safePhoto(row.image),
    version: row.updatedAt,
  });
}
export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return fail('Please sign in again.', 401);
    const row = await getPrisma().user.findUnique({
      where: { id: user.id },
      select: fields,
    });
    return row ? profile(row) : fail('Please sign in again.', 401);
  } catch {
    return fail('Could not load your profile.', 503);
  }
}
async function decode(value: unknown) {
  if (typeof value !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(value))
    throw Error();
  const input = Buffer.from(value.slice(value.indexOf(',') + 1), 'base64');
  if (input.length > 5 * 1024 * 1024) throw Error();
  const image = sharp(input, { limitInputPixels: 20000000 });
  const info = await image.metadata();
  if (!['jpeg', 'png', 'webp'].includes(info.format ?? '') || (info.pages ?? 1) > 1) throw Error();
  const bytes = await image
    .rotate()
    .resize(320, 320, { fit: 'cover' })
    .webp({ quality: 85 })
    .toBuffer();
  return 'data:image/webp;base64,' + bytes.toString('base64');
}
export async function PATCH(req: NextRequest) {
  if (
    req.headers.get('origin') !== req.nextUrl.origin ||
    req.headers.get('content-type')?.split(';')[0] !== 'application/json'
  )
    return fail('Invalid request.', 403);
  try {
    const user = await currentUser();
    if (!user) return fail('Please sign in again.', 401);
    const reader = req.body?.getReader();
    if (!reader) return fail('Missing request.');
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 7010000) {
        await reader.cancel();
        return fail('Choose a file under 5 MB.', 413);
      }
      chunks.push(value);
    }
    let body;
    try {
      body = JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      return fail('Invalid profile.');
    }
    if (typeof body?.name !== 'string' || typeof body.phone !== 'string')
      return fail('Check your details.');
    const name = body.name.trim();
    if (!name || name.length > 80 || /[\p{Cc}]/u.test(name))
      return fail('Enter a name of 1–80 characters.');
    const phone = body.phone.replace(/[\s()-]/g, '').replace(/^(?:0|94)(?=7\d{8}$)/, '+94') || null;
    if (phone && !/^\+947\d{8}$/.test(phone)) return fail('Enter a Sri Lankan mobile number.');
    const db = getPrisma();
    const old = await db.user.findUnique({
      where: { id: user.id },
      select: { phone: true, updatedAt: true, email: true },
    });
    if (!old || body.email !== old.email || body.version !== old.updatedAt.toISOString())
      return fail('Profile changed. Refresh and try again.', 409);
    let customPhoto: string | null | undefined;
    if (body.photo === null) customPhoto = null;
    else if (body.photo !== undefined) {
      try {
        customPhoto = await decode(body.photo);
      } catch {
        return fail('Choose a valid JPG, PNG or WebP up to 5 MB and 20 megapixels.');
      }
    }
    const row = await db.user.update({
      where: { id: user.id, updatedAt: old.updatedAt, disabledAt: null },
      data: {
        name,
        phone,
        ...(old.phone !== phone ? { phoneVerified: null } : {}),
        ...(customPhoto !== undefined ? { customPhoto } : {}),
      },
      select: fields,
    });
    return profile(row);
  } catch (e) {
    if (e && typeof e === 'object' && 'code' in e) {
      if (e.code === 'P2002') return fail('This phone number is unavailable.', 409);
      if (e.code === 'P2025') return fail('Refresh your profile and try again.', 409);
    }
    return fail('Could not save changes. Try again.', 503);
  }
}
