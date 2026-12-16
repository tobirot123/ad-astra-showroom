import { NextResponse } from "next/server"
import { errorResponse, requireActor } from "@/lib/http"
import { withDb } from "@/lib/repo"

export async function POST(request: Request) {
  try {
    await requireActor()
    const body = (await request.json()) as { slug?: string }
    const slug = body.slug?.trim() ?? ""
    const exists = await withDb((db) => db.projects.some((project) => project.slug === slug))
    if (!exists) return NextResponse.json({ error: "Ese proyecto no existe." }, { status: 404 })
    const response = NextResponse.json({ ok: true })
    response.cookies.set("adastra_project", slug, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 })
    return response
  } catch (error) {
    return errorResponse(error)
  }
}
