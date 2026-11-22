import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../db.js";
import { requireAuth, type AuthRequest } from "../auth.js";
import { computeDueAt, isOverdue } from "../sla.js";

export const ticketsRouter = Router();
ticketsRouter.use(requireAuth);

const priority = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);
const status = z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]);

const createSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(3).max(4000),
  priority: priority.default("MEDIUM"),
  assignedToId: z.string().optional(),
});

const updateSchema = z.object({
  status: status.optional(),
  assignedToId: z.string().nullable().optional(),
});

const selectUser = { select: { id: true, name: true, email: true } };

ticketsRouter.get("/", async (req, res, next) => {
  try {
    const filters: Prisma.TicketWhereInput = {};
    const statusQuery = status.safeParse(req.query.status);
    if (statusQuery.success) filters.status = statusQuery.data;
    const priorityQuery = priority.safeParse(req.query.priority);
    if (priorityQuery.success) filters.priority = priorityQuery.data;

    const tickets = await prisma.ticket.findMany({
      where: filters,
      orderBy: [{ status: "asc" }, { dueAt: "asc" }],
      include: { assignedTo: selectUser, createdBy: selectUser },
    });
    res.json(tickets);
  } catch (error) {
    next(error);
  }
});

ticketsRouter.post("/", async (req: AuthRequest, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
      return;
    }
    const { title, description, priority: ticketPriority, assignedToId } = parsed.data;

    const ticket = await prisma.ticket.create({
      data: {
        title,
        description,
        priority: ticketPriority,
        dueAt: computeDueAt(ticketPriority),
        createdById: req.user!.sub,
        assignedToId: assignedToId ?? null,
      },
      include: { assignedTo: selectUser, createdBy: selectUser },
    });
    res.status(201).json(ticket);
  } catch (error) {
    next(error);
  }
});

ticketsRouter.get("/stats", async (_req, res, next) => {
  try {
    const [byStatus, overdue] = await Promise.all([
      prisma.ticket.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.ticket.count({
        where: { status: { in: ["OPEN", "IN_PROGRESS"] }, dueAt: { lt: new Date() } },
      }),
    ]);
    res.json({
      byStatus: Object.fromEntries(byStatus.map((row) => [row.status, row._count._all])),
      overdue,
    });
  } catch (error) {
    next(error);
  }
});

ticketsRouter.get("/:id", async (req, res, next) => {
  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: req.params.id },
      include: { assignedTo: selectUser, createdBy: selectUser },
    });
    if (!ticket) {
      res.status(404).json({ error: "Ticket not found" });
      return;
    }
    res.json({ ...ticket, overdue: isOverdue(ticket.dueAt) });
  } catch (error) {
    next(error);
  }
});

ticketsRouter.patch("/:id", async (req, res, next) => {
  try {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
      return;
    }
    const ticket = await prisma.ticket.update({
      where: { id: req.params.id },
      data: parsed.data,
      include: { assignedTo: selectUser, createdBy: selectUser },
    });
    res.json(ticket);
  } catch (error) {
    next(error);
  }
});
