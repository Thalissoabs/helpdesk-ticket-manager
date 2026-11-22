const API = "/api";

export type Ticket = {
  id: string;
  title: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  dueAt: string;
  createdAt: string;
  assignedTo?: { id: string; name: string } | null;
};

export type Stats = { byStatus: Record<string, number>; overdue: number };

function authHeaders(token: string): HeadersInit {
  return { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
}

export async function login(email: string, password: string): Promise<string> {
  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error("Invalid email or password");
  const data = (await res.json()) as { token: string };
  return data.token;
}

export async function listTickets(token: string, status = "", priority = ""): Promise<Ticket[]> {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (priority) params.set("priority", priority);
  const res = await fetch(`${API}/tickets?${params}`, { headers: authHeaders(token) });
  if (!res.ok) throw new Error("Could not load tickets");
  return (await res.json()) as Ticket[];
}

export async function getStats(token: string): Promise<Stats> {
  const res = await fetch(`${API}/tickets/stats`, { headers: authHeaders(token) });
  if (!res.ok) throw new Error("Could not load stats");
  return (await res.json()) as Stats;
}

export async function createTicket(
  token: string,
  input: { title: string; description: string; priority: Ticket["priority"] },
): Promise<Ticket> {
  const res = await fetch(`${API}/tickets`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error("Could not create ticket");
  return (await res.json()) as Ticket;
}

export async function updateStatus(token: string, id: string, status: Ticket["status"]): Promise<void> {
  const res = await fetch(`${API}/tickets/${id}`, {
    method: "PATCH",
    headers: authHeaders(token),
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("Could not update ticket");
}
