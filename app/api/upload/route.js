import { NextResponse } from 'next/server';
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

function getImageKitConfig() {
  const privateKey = (process.env.IMAGEKIT_PRIVATE_KEY || '').trim();
  const publicKey = (process.env.IMAGEKIT_PUBLIC_KEY || process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY || '').trim();
  const urlEndpoint = (process.env.IMAGEKIT_URL_ENDPOINT || process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT || '').trim();
  return { privateKey, publicKey, urlEndpoint };
}

export async function POST(request) {
  try {
    const [user, adminAuth] = await Promise.all([getCurrentUser(), verifyServerAdminAuth()]);
    const isAuthorized = (user && user.accountType === 'farmer') || adminAuth.authorized;
    if (!isAuthorized) {
      return NextResponse.json({ message: 'Sign in with a farmer or admin account to upload images.' }, { status: 401 });
    }

    const { privateKey, urlEndpoint } = getImageKitConfig();
    if (!privateKey) {
      return NextResponse.json(
        {
          message:
            'ImageKit.io is not configured yet. Please add IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT to your .env file and restart the server.',
        },
        { status: 500 }
      );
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
    const base64File = Buffer.from(bytes).toString('base64');
    const dataUri = `data:${file.type};base64,${base64File}`;
    const filename = `product-${Date.now()}-${crypto.randomBytes(5).toString('hex')}${extension}`;

    const uploadBody = new FormData();
    uploadBody.append('file', dataUri);
    uploadBody.append('fileName', filename);
    uploadBody.append('folder', '/farm-fresh-products');
    uploadBody.append('useUniqueFileName', 'true');

    const authHeader = Buffer.from(`${privateKey}:`).toString('base64');
    const ikResponse = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
      },
      body: uploadBody,
    });

    const ikData = await ikResponse.json();
    if (!ikResponse.ok || !ikData?.url) {
      console.error('ImageKit upload failed:', ikData);
      return NextResponse.json(
        { message: ikData?.message || 'Unable to upload image to ImageKit.io. Please verify your ImageKit credentials.' },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        url: ikData.url,
        fileId: ikData.fileId || '',
        filename: ikData.name || filename,
        size: ikData.size || file.size,
        storage: urlEndpoint ? `ImageKit.io (${urlEndpoint})` : 'ImageKit.io CDN',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Image upload error:', error);
    return NextResponse.json({ message: 'Unable to upload image to ImageKit.io.' }, { status: 500 });
  }
}
