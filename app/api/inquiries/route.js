import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Inquiry from '@/models/Inquiry';
import Farmer from '@/models/Farmer';
import { getCurrentUser } from '@/lib/server/authSession';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: 'Sign in to view inquiries.' }, { status: 401 });
    }

    await dbConnect();
    if (user.accountType === 'farmer') {
      const farmer = await Farmer.findOne({ owner: user._id });
      if (!farmer) return NextResponse.json({ inquiries: [] });
      const inquiries = await Inquiry.find({ farmerId: farmer._id }).sort({ createdAt: -1 }).limit(100);
      return NextResponse.json({ inquiries: inquiries.map((i) => i.toJSON()) });
    }

    const inquiries = await Inquiry.find({ senderId: user._id }).sort({ createdAt: -1 }).limit(100);
    return NextResponse.json({ inquiries: inquiries.map((i) => i.toJSON()) });
  } catch (error) {
    console.error('Inquiries fetch error:', error);
    return NextResponse.json({ message: 'Unable to load inquiries.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await dbConnect();
    const user = await getCurrentUser();
    const body = await request.json();

    const farmerId = typeof body.farmerId === 'string' ? body.farmerId.trim() : '';
    const senderName = typeof body.senderName === 'string' ? body.senderName.trim() : user?.fullName || '';
    const senderContact =
      typeof body.senderContact === 'string' ? body.senderContact.trim() : user?.phone || user?.email || '';
    const subject = typeof body.subject === 'string' && body.subject.trim() ? body.subject.trim() : 'General Inquiry';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!mongoose.isValidObjectId(farmerId)) {
      return NextResponse.json({ message: 'Invalid farmer selected.' }, { status: 400 });
    }
    if (senderName.length < 2 || senderName.length > 120) {
      return NextResponse.json({ message: 'Please enter your name (at least 2 characters).' }, { status: 400 });
    }
    if (senderContact.length < 4 || senderContact.length > 160) {
      return NextResponse.json({ message: 'Please provide a valid phone number or email address.' }, { status: 400 });
    }
    if (message.length < 5 || message.length > 1500) {
      return NextResponse.json({ message: 'Please enter a message of at least 5 characters.' }, { status: 400 });
    }

    const farmer = await Farmer.findById(farmerId);
    if (!farmer) {
      return NextResponse.json({ message: 'Farmer profile not found.' }, { status: 404 });
    }

    const inquiry = await Inquiry.create({
      farmerId: farmer._id,
      farmerName: farmer.name,
      farmName: farmer.farmName,
      senderId: user?._id || null,
      senderName,
      senderContact,
      subject,
      message,
      status: 'Unread',
    });

    return NextResponse.json({ inquiry: inquiry.toJSON() }, { status: 201 });
  } catch (error) {
    console.error('Inquiry submission error:', error);
    return NextResponse.json({ message: 'Unable to send inquiry.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.accountType !== 'farmer') {
      return NextResponse.json({ message: 'Only farmers can reply to inquiries.' }, { status: 403 });
    }

    const body = await request.json();
    const inquiryId = typeof body.inquiryId === 'string' ? body.inquiryId.trim() : '';
    const status = ['Unread', 'Replied', 'Archived'].includes(body.status) ? body.status : 'Replied';
    const farmerReply = typeof body.farmerReply === 'string' ? body.farmerReply.trim() : '';

    if (!mongoose.isValidObjectId(inquiryId)) {
      return NextResponse.json({ message: 'Invalid inquiry ID.' }, { status: 400 });
    }

    await dbConnect();
    const farmer = await Farmer.findOne({ owner: user._id });
    if (!farmer) {
      return NextResponse.json({ message: 'Farm profile not found.' }, { status: 404 });
    }

    const inquiry = await Inquiry.findOneAndUpdate(
      { _id: inquiryId, farmerId: farmer._id },
      {
        $set: {
          status,
          ...(farmerReply ? { farmerReply, repliedAt: new Date() } : {}),
        },
      },
      { new: true }
    );

    if (!inquiry) {
      return NextResponse.json({ message: 'Inquiry not found.' }, { status: 404 });
    }

    return NextResponse.json({ inquiry: inquiry.toJSON() });
  } catch (error) {
    console.error('Inquiry update error:', error);
    return NextResponse.json({ message: 'Unable to update inquiry.' }, { status: 500 });
  }
}
