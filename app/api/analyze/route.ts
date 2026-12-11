import { NextRequest, NextResponse } from 'next/server';
import { findUserByLicenseKey, updateUserCreditsAndLastUsed } from '@/lib/sheets';
import { createDeepSeekStream, ReviewInput } from '@/lib/deepseek';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': process.env.CHROME_EXTENSION_ORIGIN || '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Expose-Headers': 'X-Remaining-Credits',
};

const inFlightKeys = new Set<string>();

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { licenseKey, productName, reviews } = body as {
      licenseKey?: string;
      productName?: string;
      reviews?: ReviewInput[];
    };

    if (!licenseKey || !productName || !Array.isArray(reviews) || reviews.length < 5) {
      return NextResponse.json(
        {
          error: 'INVALID_PAYLOAD',
          message: 'Minimal 5 ulasan diperlukan untuk analisis.',
        },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const normalizedKey = licenseKey.trim().toUpperCase();
    if (inFlightKeys.has(normalizedKey)) {
      return NextResponse.json(
        { error: 'CONCURRENT_REQUEST', message: 'Analisis sebelumnya masih diproses. Harap tunggu.' },
        { status: 429, headers: CORS_HEADERS }
      );
    }

    inFlightKeys.add(normalizedKey);
    try {
      const user = await findUserByLicenseKey(normalizedKey);
      if (!user || user.remainingCredits <= 0) {
        return NextResponse.json(
          {
            error: 'INSUFFICIENT_CREDITS',
            message: 'License Key tidak valid atau kredit Anda sudah habis.',
          },
          { status: 403, headers: CORS_HEADERS }
        );
      }

      const safeProductName = String(productName).trim().slice(0, 200);
      const trimmedReviews = reviews.slice(0, 80).map((r) => ({
        rating: Number(r.rating) || 5,
        comment: String(r.comment || '').trim().slice(0, 500),
      }));
      const stream = await createDeepSeekStream(safeProductName, trimmedReviews);

      const remainingCredits = user.remainingCredits - 1;
      await updateUserCreditsAndLastUsed(user.rowIndex, remainingCredits, new Date().toISOString());

      return new NextResponse(stream, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          'Content-Type': 'text/plain; charset=utf-8',
          'X-Remaining-Credits': String(remainingCredits),
        },
      });
    } finally {
      inFlightKeys.delete(normalizedKey);
    }
  } catch (error) {
    console.error('Error in /api/analyze:', error);
    return NextResponse.json(
      { error: 'INTERNAL_ERROR', message: 'Terjadi kesalahan saat memproses analisis.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
