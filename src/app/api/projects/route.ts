import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Authentication required. Please log in.' }, { status: 401 });
    }
    let projectsQuery: any[];
    let guestsQuery: any[];
    let checklistQuery: any[];

    if (user.role === 'admin') {
      projectsQuery = db.prepare('SELECT * FROM projects ORDER BY createdAt DESC').all();
      guestsQuery = db.prepare('SELECT * FROM guests').all();
      checklistQuery = db.prepare('SELECT * FROM checklist').all();
    } else {
      projectsQuery = db.prepare('SELECT * FROM projects WHERE customerId = ? ORDER BY createdAt DESC').all(user.id);
      guestsQuery = db.prepare('SELECT * FROM guests WHERE customerId = ?').all(user.id);
      checklistQuery = db.prepare('SELECT * FROM checklist WHERE customerId = ?').all(user.id);
    }

    const projects = projectsQuery.map((p) => ({
      ...p,
      planData: p.planData && typeof p.planData === 'string' && p.planData.trim().length > 0 ? (() => { try { return JSON.parse(p.planData); } catch { return null; } })() : null,
    }));

    return NextResponse.json({
      success: true,
      projects,
      guests: guestsQuery,
      checklist: checklistQuery.map((c) => ({ ...c, completed: c.completed === 1 })),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Authentication required. Please log in.' }, { status: 401 });
    }
    const body = await req.json();

    const {
      title,
      category = 'wedding',
      city = user.city || 'Lahore',
      eventDate = '2026-11-20',
      totalBudget = 1500000,
      guestCount = 300,
      planData,
    } = body;

    const newId = `proj-${Date.now().toString().slice(-4)}`;
    const now = new Date().toISOString().split('T')[0];

    db.prepare(`
      INSERT INTO projects (id, customerId, title, category, city, eventDate, totalBudget, spentBudget, guestCount, status, planData, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 'planning', ?, ?)
    `).run(
      newId,
      user.id,
      title || 'My Event Project',
      category,
      city,
      eventDate,
      totalBudget,
      guestCount,
      planData ? JSON.stringify(planData) : null,
      now
    );

    const created = db.prepare('SELECT * FROM projects WHERE id = ?').get(newId);
    return NextResponse.json({ success: true, project: created });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
