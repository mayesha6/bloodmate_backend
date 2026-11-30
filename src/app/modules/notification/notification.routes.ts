import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import { Role } from "../user/user.interface";
import { NotificationControllers } from "./notification.controller";
import { NotificationValidation } from "./notification.validation";

const router = Router();

router.post(
  "/",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(NotificationValidation.createNotificationZodSchema),
  NotificationControllers.createNotification
);

router.get(
  "/incoming",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  NotificationControllers.getMyIncomingNotifications
);

router.get(
  "/",
  checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
  NotificationControllers.getAllNotifications
);

router.get(
  "/:id",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  NotificationControllers.getSingleNotification
);

router.patch(
  "/:id/respond",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(NotificationValidation.respondNotificationZodSchema),
  NotificationControllers.respondToNotification
);

router.patch(
  "/:id",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(NotificationValidation.updateNotificationZodSchema),
  NotificationControllers.updateNotification
);

router.delete(
  "/:id",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  NotificationControllers.deleteNotification
);

export const NotificationRoutes = router;
