import { NextResponse } from 'next/server';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { getCurrentUser } from '@/lib/server/authSession';
import { verifyServerAdminAuth } from '@/lib/server/adminService';

const ALLOWED_MIME_TYPES = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(request) {
  try {
    const [user, adminAuth] = await Promise.all([getCurrentUser(), verifyServerAdminAuth()]);
    const isAuthorized = (user && user.accountType === 'farmer') || adminAuth.authorized;
    if (!isAuthorized) {
      return NextResponse.json({ message: 'Sign in with a farmer or admin account to upload images.' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file === 'string') {
      return NextResponse.json({ message: 'No image file provided.' }, { status: 400 });
    }

    const extension = ALLOWED_MIME_TYPES[file.type];
    if (!extension) {
      return NextResponse.json({ message: 'Only JPEG, PNG, WebP, or GIF images are supported.' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ message: 'Image must be smaller than 5MB.' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'products');
    await mkdir(uploadDir, { recursive: true });

    const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${extension}`;
    const filepath = path.join(uploadDir, filename);
    await writeFile(filepath, buffer);

    const publicUrl = `/uploads/products/${filename}`;
    return NextResponse.json(
      {
        url: publicUrl,
        filename,
        size: buffer.length,
        storage: 'public/uploads/products',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Image upload error:', error);
    return NextResponse.json({ message: 'Unable to save uploaded image.' }, { status: 500 });
  }
}
