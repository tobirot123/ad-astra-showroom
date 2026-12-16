"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import "../gewin.css"

export default function GewinLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const ready = email.trim().length > 0 && password.length > 0

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!ready || loading) return
    setLoading(true)
    setError("")
    const response = await fetch("/api/gewin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    })
    const json = await response.json().catch(() => ({}))
    setLoading(false)
    if (!response.ok) {
      setError(json.error ?? "No pudimos ingresar.")
      return
    }
    router.replace("/admin/gewin")
  }

  return (
    <main className="gw gw-login" data-testid="gewin-login">
      <form onSubmit={(event) => void submit(event)}>
        <img src="/wayra/logo/wayra-wordmark-white.png" alt="Wayra Boulevard" />
        <h1>Bienvenido de nuevo</h1>
        <label>
          Usuario
          <input data-testid="gewin-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label>
          Contraseña
          <input data-testid="gewin-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        {error ? <p className="gw-error">{error}</p> : null}
        <button data-testid="gewin-submit" type="submit" disabled={!ready || loading}>{loading ? "Ingresando…" : "Ingresar"}</button>
      </form>
    </main>
  )
}
