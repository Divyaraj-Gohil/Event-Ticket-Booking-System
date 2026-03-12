import { Router } from "express";
import {
  createEventHandler,
  getAvailabilityHandler,
  holdSeatHandler,
  listEventsHandler,
  purchaseTicketsHandler,
} from "../controllers/events.controller";

const router = Router();

router.post("/events", createEventHandler);
router.get("/events", listEventsHandler);
router.get("/events/:id/availability", getAvailabilityHandler);
router.post("/events/:id/purchase", purchaseTicketsHandler);
router.post("/events/:id/hold", holdSeatHandler);

export default router;

