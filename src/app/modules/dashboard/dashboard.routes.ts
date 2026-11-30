import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import { Role } from "../user/user.interface";
import { DashboardControllers } from "./dashboard.controller";
import { DashboardValidation } from "./dashboard.validation";

const router = Router();

router.get(
  "/stats",
  checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
  DashboardControllers.getStats
);

router.get(
  "/flagged-requests",
  checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
  DashboardControllers.getFlaggedRequests
);

router.post(
  "/notes",
  checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(DashboardValidation.createModerationNoteZodSchema),
  DashboardControllers.createModerationNote
);

router.get(
  "/notes",
  checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
  DashboardControllers.getAllModerationNotes
);

router.get(
  "/notes/:id",
  checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
  DashboardControllers.getSingleModerationNote
);

router.patch(
  "/notes/:id",
  checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(DashboardValidation.updateModerationNoteZodSchema),
  DashboardControllers.updateModerationNote
);

router.delete(
  "/notes/:id",
  checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
  DashboardControllers.deleteModerationNote
);

export const DashboardRoutes = router;
