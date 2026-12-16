"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

type Status = "disponible" | "reservada" | "vendida" | "bloqueada"

type UnitRow = {
  id: string
  codigo: string
  descripcion: string
  cluster: string
  tipo: string
  operacion: "venta" | "alquiler"
  estado: Status
  precio: number | null
  mostrarPrecio: boolean
  notas: string
}

type Snapshot = {
  user: { nombre: string; email: string; rol: string }
  ephemeral: boolean
  showPrices: boolean
  showAvailability: boolean
  units: UnitRow[]
}

type Lead = { nombre: string; email: string; telefono: string; createdAt: string }

const STATUSES: { id: Status; label: string; tone: string }[] = [
  { id: "disponible", label: "Disponible", tone: "green" },
  { id: "reservada", label: "Reservado", tone: "amber" },
  { id: "vendida", label: "Vendido", tone: "red" },
  { id: "bloqueada", label: "No disponible", tone: "gray" },
]

function toneOf(id: string) {
  return STATUSES.find((row) => row.id === id)?.tone ?? "gray"
}
function labelOf(id: string) {
  return STATUSES.find((row) => row.id === id)?.label ?? id
}
function money(value: number | null) {
  if (value == null) return "—"
  return `USD ${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(value)}`
}

export function GewinApp({ section }: { section: "unidades" | "contactos" }) {
  const router = useRouter()
  const [data, setData] = useState<Snapshot | null>(null)
  const [collapsed, setCollapsed] = useState(false)

  async function reload() {
    const response = await fetch("/api/gewin/me")
    if (response.status === 401) {
      router.replace("/admin/gewin/login")
      return
    }
    if (!response.ok) return
    setData(await response.json())
  }

  useEffect(() => {
    void reload()
  }, [])

  async function logout() {
    await fetch("/api/gewin/logout", { method: "POST" })
    router.replace("/admin/gewin/login")
  }

  if (!data) {
    return <div className="gw"><p className="gw-body">Cargando…</p></div>
  }

  return (
    <div className={collapsed ? "gw is-collapsed" : "gw"} data-testid="gewin-app">
      <div className="gw-shell">
        <aside className="gw-side">
          <div className="gw-brand">
            <img src="/wayra/logo/wayra-wordmark-white.png" alt="Wayra Boulevard" />
            <a href="/s/wayra" target="_blank" rel="noreferrer">Ver el showroom</a>
          </div>
          <nav className="gw-nav">
            <Link href="/admin/gewin" aria-current={section === "unidades" ? "page" : undefined} data-testid="gewin-nav-unidades">Unidades</Link>
            <Link href="/admin/gewin/contactos" aria-current={section === "contactos" ? "page" : undefined} data-testid="gewin-nav-contactos">Contactos</Link>
          </nav>
          <button className="gw-logout" type="button" data-testid="gewin-logout" onClick={() => void logout()}>Cerrar sesión</button>
        </aside>
        <div className="gw-main">
          <header className="gw-top">
            <button className="gw-collapse" type="button" aria-label="Ocultar menú" onClick={() => setCollapsed((value) => !value)}>☰</button>
            <p className="gw-crumb">Wayra <span>/ {section === "unidades" ? "Unidades" : "Contactos"}</span></p>
            <div className="gw-user">
              <div>
                <strong>{data.user.nombre}</strong>
                <small>{data.user.email}</small>
              </div>
              <span className="gw-badge">{data.user.rol}</span>
              <span className="gw-avatar" aria-hidden="true">G</span>
            </div>
          </header>
          <div className="gw-body">
            {section === "unidades" ? <Units data={data} onChange={reload} /> : <Contacts />}
            {data.ephemeral ? <p className="gw-note">Sin base de datos, estos cambios se pierden al reiniciar el servidor.</p> : null}
          </div>
        </div>
      </div>
    </div>
  )
}

function Units({ data, onChange }: { data: Snapshot; onChange: () => Promise<void> }) {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("")
  const [pageSize, setPageSize] = useState(10)
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState<{ codigo: string; field: "estado" | "precio" } | null>(null)
  const [open, setOpen] = useState<UnitRow | null>(null)
  const [bulk, setBulk] = useState(false)
  const [message, setMessage] = useState("")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return data.units.filter((unit) => {
      if (status && unit.estado !== status) return false
      if (!q) return true
      return `${unit.codigo} ${unit.descripcion} ${unit.cluster}`.toLowerCase().includes(q)
    })
  }, [data.units, query, status])

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, pages - 1)
  const slice = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize)

  async function save(codigo: string, patch: Record<string, unknown>) {
    const response = await fetch("/api/gewin/units", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ codigo, ...patch }),
    })
    if (!response.ok) {
      const json = await response.json().catch(() => ({}))
      setMessage(json.error ?? "No se pudo guardar.")
      return
    }
    setEditing(null)
    await onChange()
  }

  async function saveFlags(patch: { showPrices?: boolean; showAvailability?: boolean }) {
    await fetch("/api/gewin/settings", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(patch),
    })
    await onChange()
  }

  return (
    <>
      <h1>Unidades</h1>
      <p className="lede">Gestión de unidades del proyecto</p>
      <div className="gw-switches">
        <label>
          <input data-testid="gewin-show-prices" type="checkbox" checked={data.showPrices} onChange={(event) => void saveFlags({ showPrices: event.target.checked })} />
          Mostrar precios en la web
        </label>
        <label>
          <input data-testid="gewin-show-availability" type="checkbox" checked={data.showAvailability} onChange={(event) => void saveFlags({ showAvailability: event.target.checked })} />
          Mostrar disponibilidad en la web
        </label>
      </div>
      <div className="gw-card">
        <div className="gw-tools">
          <input data-testid="gewin-search" placeholder="Buscar unidades" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0) }} />
          <select data-testid="gewin-filter" value={status} aria-label="Disponibilidad" onChange={(event) => { setStatus(event.target.value); setPage(0) }}>
            <option value="">Disponibilidad</option>
            {STATUSES.map((row) => <option key={row.id} value={row.id}>{row.label}</option>)}
          </select>
          <button type="button" data-testid="gewin-csv" onClick={() => setBulk(true)}>Actualización masiva</button>
        </div>
        <table className="gw-table">
          <thead>
            <tr>
              <th>Unidad</th>
              <th>Tipo oferta</th>
              <th>Disponibilidad</th>
              <th>Precio</th>
            </tr>
          </thead>
          <tbody>
            {slice.map((unit) => (
              <tr key={unit.id} data-testid={`gewin-row-${unit.codigo}`} onClick={() => setOpen(unit)}>
                <td className="gw-unit"><b>{unit.codigo}</b><span>{unit.descripcion}</span></td>
                <td>{unit.operacion === "alquiler" ? "EN ALQUILER" : "EN VENTA"}</td>
                <td onClick={(event) => event.stopPropagation()}>
                  {editing?.codigo === unit.codigo && editing.field === "estado" ? (
                    <select
                      autoFocus
                      defaultValue={unit.estado}
                      data-testid={`gewin-status-${unit.codigo}`}
                      onBlur={() => setEditing(null)}
                      onChange={(event) => void save(unit.codigo, { estado: event.target.value })}
                    >
                      {STATUSES.map((row) => <option key={row.id} value={row.id}>{row.label}</option>)}
                    </select>
                  ) : (
                    <button className={`gw-pill ${toneOf(unit.estado)}`} type="button" onClick={() => setEditing({ codigo: unit.codigo, field: "estado" })}>
                      {labelOf(unit.estado)} ✎
                    </button>
                  )}
                </td>
                <td onClick={(event) => event.stopPropagation()}>
                  {editing?.codigo === unit.codigo && editing.field === "precio" ? (
                    <input
                      autoFocus
                      type="number"
                      min={0}
                      defaultValue={unit.precio ?? ""}
                      data-testid={`gewin-price-${unit.codigo}`}
                      onBlur={(event) => {
                        const raw = event.target.value.trim()
                        void save(unit.codigo, { precio: raw === "" ? null : Number(raw) })
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") (event.target as HTMLInputElement).blur()
                      }}
                    />
                  ) : (
                    <button className="gw-price" type="button" onClick={() => setEditing({ codigo: unit.codigo, field: "precio" })}>
                      {money(unit.precio)} ✎
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="gw-pages">
          <span>{filtered.length === 0 ? "Sin unidades" : `${safePage * pageSize + 1}–${Math.min(filtered.length, (safePage + 1) * pageSize)} de ${filtered.length}`}</span>
          <div>
            <select aria-label="Filas" data-testid="gewin-page-size" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(0) }}>
              {[5, 10, 25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
            <button type="button" disabled={safePage === 0} onClick={() => setPage((value) => value - 1)}>Anterior</button>
            <button type="button" disabled={safePage >= pages - 1} onClick={() => setPage((value) => value + 1)}>Siguiente</button>
          </div>
        </div>
        {message ? <p className="gw-error">{message}</p> : null}
      </div>
      {open ? <Drawer unit={data.units.find((item) => item.codigo === open.codigo) ?? open} onClose={() => setOpen(null)} onSaved={async () => { await onChange(); setOpen(null) }} /> : null}
      {bulk ? <Bulk onClose={() => setBulk(false)} onDone={async (text) => { setMessage(text); setBulk(false); await onChange() }} /> : null}
    </>
  )
}

function Drawer({ unit, onClose, onSaved }: { unit: UnitRow; onClose: () => void; onSaved: () => Promise<void> }) {
  const [operacion, setOperacion] = useState(unit.operacion)
  const [precio, setPrecio] = useState(unit.precio == null ? "" : String(unit.precio))
  const [mostrar, setMostrar] = useState(unit.mostrarPrecio)
  const [estado, setEstado] = useState(unit.estado)
  const [notas, setNotas] = useState(unit.notas)
  const [error, setError] = useState("")

  async function save() {
    const raw = precio.trim()
    const response = await fetch("/api/gewin/units", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        codigo: unit.codigo,
        operacion,
        precio: raw === "" ? null : Number(raw),
        mostrarPrecio: mostrar,
        estado,
        notas,
      }),
    })
    const json = await response.json().catch(() => ({}))
    if (!response.ok) {
      setError(json.error ?? "No se pudo guardar.")
      return
    }
    await onSaved()
  }

  return (
    <div className="gw-modal">
      <button className="gw-scrim" type="button" aria-label="Cerrar detalle" onClick={onClose} />
      <aside className="gw-drawer" data-testid="gewin-drawer">
        <h2>Detalle de unidad</h2>
        <p className="ro">Proyecto<br /><b>Wayra Boulevard</b></p>
        <p className="ro">Cluster<br /><b>{unit.cluster}</b></p>
        <p className="ro">Tipo de oferta<br /><b>{unit.operacion === "alquiler" ? "EN ALQUILER" : "EN VENTA"}</b></p>
        <label>
          Tipo de oferta
          <select value={operacion} onChange={(event) => setOperacion(event.target.value as "venta" | "alquiler")}>
            <option value="venta">EN VENTA</option>
            <option value="alquiler">EN ALQUILER</option>
          </select>
        </label>
        <label>
          Precio
          <input data-testid="gewin-drawer-price" type="number" min={0} value={precio} onChange={(event) => setPrecio(event.target.value)} />
        </label>
        <label>
          <span>
            <input data-testid="gewin-show-unit-price" type="checkbox" checked={mostrar} onChange={(event) => setMostrar(event.target.checked)} /> Mostrar precio de unidad
          </span>
        </label>
        <label>
          Disponibilidad
          <select data-testid="gewin-drawer-status" value={estado} onChange={(event) => setEstado(event.target.value as Status)}>
            {STATUSES.map((row) => <option key={row.id} value={row.id}>{row.label}</option>)}
          </select>
        </label>
        <label>
          Notas del vendedor
          <textarea rows={4} value={notas} onChange={(event) => setNotas(event.target.value)} />
        </label>
        {error ? <p className="gw-error">{error}</p> : null}
        <button className="gw-primary" type="button" data-testid="gewin-save" onClick={() => void save()}>Guardar cambios</button>
      </aside>
    </div>
  )
}

function Bulk({ onClose, onDone }: { onClose: () => void; onDone: (message: string) => Promise<void> }) {
  const [error, setError] = useState("")

  async function upload(file: File) {
    if (file.size > 10 * 1024 * 1024) {
      setError("El archivo supera los 10 MB.")
      return
    }
    const body = new FormData()
    body.set("file", file)
    const response = await fetch("/api/gewin/csv", { method: "POST", body })
    const json = await response.json().catch(() => ({}))
    if (!response.ok) {
      setError(json.error ?? "No se pudo importar.")
      return
    }
    const extra = json.errors?.length ? ` ${json.errors.slice(0, 3).join(" ")}` : ""
    await onDone(`Se actualizaron ${json.updated} unidades.${extra}`)
  }

  return (
    <div className="gw-modal">
      <button className="gw-scrim" type="button" aria-label="Cerrar" onClick={onClose} />
      <div className="gw-card">
        <h2>Actualización masiva</h2>
        <p className="lede">CSV de hasta 10 MB. Las filas se cruzan por el ID de la unidad.</p>
        <a className="gw-ghost" data-testid="gewin-template" href="/api/gewin/csv">Descargar plantilla CSV</a>
        <label className="gw-drop">
          Arrastrá el CSV o hacé clic para elegirlo
          <input data-testid="gewin-file" type="file" accept=".csv,text/csv" onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void upload(file)
          }} />
        </label>
        {error ? <p className="gw-error">{error}</p> : null}
      </div>
    </div>
  )
}

function Contacts() {
  const [leads, setLeads] = useState<Lead[] | null>(null)
  const [query, setQuery] = useState("")
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [pageSize, setPageSize] = useState(10)
  const [page, setPage] = useState(0)

  useEffect(() => {
    void fetch("/api/gewin/leads").then(async (response) => {
      if (!response.ok) return
      const json = await response.json()
      setLeads(json.leads ?? [])
    })
  }, [])

  const filtered = (leads ?? []).filter((lead) => {
    const q = query.trim().toLowerCase()
    if (q && !`${lead.nombre} ${lead.email} ${lead.telefono}`.toLowerCase().includes(q)) return false
    const day = lead.createdAt.slice(0, 10)
    if (from && day < from) return false
    if (to && day > to) return false
    return true
  })
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, pages - 1)
  const slice = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize)

  return (
    <>
      <h1>Contactos</h1>
      <p className="lede">Consultas que llegaron desde el showroom de Wayra.</p>
      <div className="gw-card">
        <div className="gw-tools">
          <input data-testid="gewin-lead-search" placeholder="Buscar contactos" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0) }} />
          <input aria-label="Desde" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          <input aria-label="Hasta" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
          <a className="gw-ghost" data-testid="gewin-export" href="/api/gewin/leads?format=csv">Exportar CSV</a>
        </div>
        <table className="gw-table">
          <thead>
            <tr><th>Nombre</th><th>Email</th><th>Teléfono</th><th>Fecha registro</th></tr>
          </thead>
          <tbody>
            {slice.map((lead) => (
              <tr key={`${lead.email}-${lead.createdAt}`}>
                <td>{lead.nombre}</td>
                <td>{lead.email}</td>
                <td>{lead.telefono}</td>
                <td>{lead.createdAt ? new Date(lead.createdAt).toLocaleString("es-AR") : "—"}</td>
              </tr>
            ))}
            {leads && filtered.length === 0 ? <tr><td colSpan={4}>Todavía no hay contactos.</td></tr> : null}
          </tbody>
        </table>
        <div className="gw-pages">
          <span>{filtered.length} contactos</span>
          <div>
            <select aria-label="Filas" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(0) }}>
              {[5, 10, 25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
            <button type="button" disabled={safePage === 0} onClick={() => setPage((value) => value - 1)}>Anterior</button>
            <button type="button" disabled={safePage >= pages - 1} onClick={() => setPage((value) => value + 1)}>Siguiente</button>
          </div>
        </div>
      </div>
    </>
  )
}
