import type { Priority } from "@prisma/client";

/** SLA in hours, per priority. */
export const SLA_HOURS: Record<Priority, number> = {
  URGENT: 4,
  HIGH: 8,
  MEDIUM: 24,
  LOW: 72,
};

/**
 * Deadline for a ticket, calculated from the moment it is created.
 * Kept on the server so the client cannot change the SLA.
 */
export function computeDueAt(priority: Priority, from: Date = new Date()): Date {
  const hours = SLA_HOURS[priority];
  if (!hours) throw new Error(`Unknown priority: ${priority}`);
  return new Date(from.getTime() + hours * 60 * 60 * 1000);
}

export function isOverdue(dueAt: Date, now: Date = new Date()): boolean {
  return dueAt.getTime() < now.getTime();
}

export function hoursRemaining(dueAt: Date, now: Date = new Date()): number {
  return Math.round(((dueAt.getTime() - now.getTime()) / (60 * 60 * 1000)) * 10) / 10;
}
