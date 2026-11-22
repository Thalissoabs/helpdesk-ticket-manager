import { useEffect, useState } from "react";
import { createTicket, getStats, listTickets, login, updateStatus, type Stats, type Ticket } from "./api.js";

const PRIORITIES: Ticket["priority"][] = ["LOW", "MEDIUM", "HIGH", "URGENT"];
const STATUSES: Ticket["status"][] = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];

export default function App() {
  const [token, setToken] = useState<string>(() => localStorage.getItem("helpdesk_token") ?? "");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [form, setForm] = useState({ title: "", description: "", priority: "MEDIUM" as Ticket["priority"] });

  async function refresh(authToken = token) {
    if (!authToken) return;
    try {
      const [list, summary] = await Promise.all([listTickets(authToken, statusFilter), getStats(authToken)]);
      setTickets(list);
      setStats(summary);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, statusFilter]);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      const newToken = await login(String(data.get("email")), String(data.get("password")));
      localStorage.setItem("helpdesk_token", newToken);
      setToken(newToken);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await createTicket(token, form);
      setForm({ title: "", description: "", priority: "MEDIUM" });
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function logout() {
    localStorage.removeItem("helpdesk_token");
    setToken("");
    setTickets([]);
    setStats(null);
  }

  if (!token) {
    return (
      <main className="auth">
        <h1>Helpdesk Ticket Manager</h1>
        <p className="muted">Sign in to manage tickets and SLAs.</p>
        <form onSubmit={handleLogin} className="card">
          <label>
            Email
            <input name="email" type="email" defaultValue="admin@helpdesk.local" required />
          </label>
          <label>
            Password
            <input name="password" type="password" required />
          </label>
          <button type="submit">Sign in</button>
          {error && <p className="error">{error}</p>}
        </form>
      </main>
    );
  }

  return (
    <main className="app">
      <header>
        <div>
          <h1>Helpdesk</h1>
          <p className="muted">Tickets, priorities and SLA deadlines</p>
        </div>
        <button className="ghost" onClick={logout}>
          Sign out
        </button>
      </header>

      {stats && (
        <section className="stats">
          {STATUSES.map((status) => (
            <div key={status} className="stat">
              <span>{status.replace("_", " ")}</span>
              <strong>{stats.byStatus[status] ?? 0}</strong>
            </div>
          ))}
          <div className="stat danger">
            <span>Overdue</span>
            <strong>{stats.overdue}</strong>
          </div>
        </section>
      )}

      <section className="card">
        <h2>New ticket</h2>
        <form onSubmit={handleCreate} className="grid">
          <label>
            Title
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              minLength={3}
              required
            />
          </label>
          <label>
            Priority
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as Ticket["priority"] })}
            >
              {PRIORITIES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="span-2">
            Description
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              minLength={3}
              rows={2}
              required
            />
          </label>
          <button type="submit" className="span-2">
            Create ticket
          </button>
        </form>
      </section>

      <section className="card">
        <div className="list-header">
          <h2>Tickets</h2>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {tickets.length === 0 && <p className="muted">No tickets yet.</p>}

        <ul className="tickets">
          {tickets.map((ticket) => {
            const overdue = new Date(ticket.dueAt) < new Date() && !["RESOLVED", "CLOSED"].includes(ticket.status);
            return (
              <li key={ticket.id} className={overdue ? "overdue" : ""}>
                <div>
                  <strong>{ticket.title}</strong>
                  <p className="muted">
                    {ticket.priority} · due {new Date(ticket.dueAt).toLocaleString()}
                    {overdue ? " · overdue" : ""}
                  </p>
                </div>
                <select value={ticket.status} onChange={(e) => updateStatus(token, ticket.id, e.target.value as Ticket["status"]).then(() => refresh())}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </li>
            );
          })}
        </ul>
      </section>

      {error && <p className="error">{error}</p>}
    </main>
  );
}
