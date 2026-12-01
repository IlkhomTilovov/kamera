import { useEffect, useState } from 'react'

const BACKEND_PORT = 8000

export default function Dashboard() {
  const [stores, setStores] = useState([])
  const [stats, setStats] = useState({})

  useEffect(() => {
    const apiBase = `${window.location.protocol}//${window.location.hostname}:${BACKEND_PORT}/api`

    async function load() {
      const res = await fetch(`${apiBase}/stores`)
      const list = await res.json()
      setStores(list)

      const entries = await Promise.all(
        list.map(async (s) => {
          const r = await fetch(`${apiBase}/stores/${encodeURIComponent(s.name)}/stats`)
          return [s.name, await r.json()]
        }),
      )
      setStats(Object.fromEntries(entries))
    }

    load()
    const interval = setInterval(load, 5000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="page">
      <h2>Do'konlar bo'yicha statistika</h2>
      {stores.length === 0 && <p>Hali do'kon yo'q. Kamera sahifasidan oqimni boshlang.</p>}
      {stores.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Do'kon</th>
              <th>Bugun kirgan</th>
              <th>Bugun chiqgan</th>
              <th>Jami kirgan</th>
              <th>Jami chiqgan</th>
            </tr>
          </thead>
          <tbody>
            {stores.map((s) => {
              const st = stats[s.name] || {}
              return (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td>{st.today_in ?? '-'}</td>
                  <td>{st.today_out ?? '-'}</td>
                  <td>{st.in_count ?? '-'}</td>
                  <td>{st.out_count ?? '-'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
