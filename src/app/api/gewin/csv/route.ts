import { NextResponse } from "next/server"
import { gewinLoggedIn } from "@/lib/gewin/auth"
import { csvTemplate, importGewinCsv, loadGewin } from "@/lib/gewin/data"

export const dynamic = "force-dynamic"

const MAX_BYTES = 10 * 1024 * 1024

export async function GET() {
  if (!(await gewinLoggedIn())) return NextResponse.json({ error: "Tenés que ingresar." }, { status: 401 })
  const data = await loadGewin()
  if (!data) return NextResponse.json({ error: "No está el proyecto Wayra." }, { status: 404 })
  return new NextResponse(csvTemplate(data.units), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": "attachment; filename=wayra-unidades.csv",
    },
  })
}

export async function POST(request: Request) {
  if (!(await gewinLoggedIn())) return NextResponse.json({ error: "Tenés que ingresar." }, { status: 401 })
  const form = await request.formData().catch(() => null)
  const file = form?.get("file")
  if (!(file instanceof File)) return NextResponse.json({ error: "Elegí un archivo CSV." }, { status: 400 })
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "El archivo supera los 10 MB." }, { status: 400 })
  const text = await file.text()
  const result = await importGewinCsv(text)
  return NextResponse.json(result)
}
