import { NextRequest, NextResponse } from 'next/server';
import { findUserByEmail } from '@/lib/sheets';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email } = body as { email?: string };

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'INVALID_EMAIL', message: 'Masukkan alamat email yang valid.' },
        { status: 400 }
      );
    }

    const user = await findUserByEmail(email.trim().toLowerCase());
    if (!user) {
      return NextResponse.json(
        { found: false, message: 'Email ini belum terdaftar atau belum memiliki kredit.' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        found: true,
        remainingCredits: user.remainingCredits,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error in /api/check-credits:', error);
    return NextResponse.json(
      { error: 'INTERNAL_ERROR', message: 'Gagal memeriksa sisa kredit.' },
      { status: 500 }
    );
  }
}
