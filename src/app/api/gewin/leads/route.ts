import { NextResponse } from "next/server"
import { gewinLoggedIn } from "@/lib/gewin/auth"
import { loadGewinLeads } from "@/lib/gewin/data"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  if (!(await gewinLoggedIn())) return NextResponse.json({ error: "Tenés que ingresar." }, { status: 401 })
  const leads = await loadGewinLeads()
  const url = new URL(request.url)
  if (url.searchParams.get("format") === "csv") {
    const lines = ["Nombre,Email,Teléfono,Fecha registro"]
    for (const lead of leads) {
      lines.push([cell(lead.nombre), cell(lead.email), cell(lead.telefono), cell(lead.createdAt)].join(","))
    }
    return new NextResponse(`\uFEFF${lines.join("\n")}\n`, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": "attachment; filename=wayra-contactos.csv",
      },
    })
  }
  return NextResponse.json({ leads })
}

function cell(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}
