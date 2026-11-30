import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Notification from '@/models/Notification';
import { getPlatformSettings } from '@/lib/server/settings';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await dbConnect();
    const [notifications, settings] = await Promise.all([
      Notification.find().sort({ createdAt: -1 }).limit(10),
      getPlatformSettings(),
    ]);

    return NextResponse.json({
      notifications: notifications.map((n) => n.toJSON()),
      settings: {
        platformName: settings.platformName,
        freeDeliveryThreshold: settings.freeDeliveryThreshold,
        defaultDeliveryFee: settings.defaultDeliveryFee,
        maintenanceMode: settings.maintenanceMode,
        supportEmail: settings.supportEmail,
        supportPhone: settings.supportPhone,
      },
    });
  } catch (error) {
    console.error('Announcements load error:', error);
    return NextResponse.json({ notifications: [], settings: null });
  }
}
