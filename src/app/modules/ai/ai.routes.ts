import { Router } from "express";
import { aiRateLimiter } from "../../middlewares/aiRateLimiter";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import { Role } from "../user/user.interface";
import { AiControllers } from "./ai.controller";
import { AiValidation } from "./ai.validation";

const router = Router();

router.post(
  "/parse-request",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  aiRateLimiter,
  validateRequest(AiValidation.parseRequestZodSchema),
  AiControllers.parseBloodRequest
);

router.get(
  "/logs",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  AiControllers.getAllLogs
);

router.get(
  "/logs/:id",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  AiControllers.getSingleLog
);

router.patch(
  "/logs/:id",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(AiValidation.updateAiLogZodSchema),
  AiControllers.updateLog
);

router.delete(
  "/logs/:id",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  AiControllers.deleteLog
);

export const AiRoutes = router;
