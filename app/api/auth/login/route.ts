import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';
import { SESSION_COOKIE, signSessionToken } from '@/lib/session';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      SELECT id, workspace_id, business_name, owner_email, password_hash
      FROM tenants
      WHERE LOWER(owner_email) = LOWER(${email.trim()})
      LIMIT 1
    `;

    const tenant = rows[0];
    if (!tenant || !tenant.password_hash) {
      return NextResponse.json(
        { error: 'Invalid workspace email or password.' },
        { status: 401 }
      );
    }

    const validPassword = await bcrypt.compare(password, tenant.password_hash);
    if (!validPassword) {
      return NextResponse.json(
        { error: 'Invalid workspace email or password.' },
        { status: 401 }
      );
    }

    const token = await signSessionToken({
      tenantId: tenant.id,
      workspaceId: tenant.workspace_id,
      businessName: tenant.business_name,
      email: tenant.owner_email,
    });

    const response = NextResponse.json({
      ok: true,
      businessName: tenant.business_name,
    });

    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Server error during login.' }, { status: 500 });
  }
}