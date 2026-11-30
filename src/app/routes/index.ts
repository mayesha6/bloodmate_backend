import { Router } from "express";
import { AiRoutes } from "../modules/ai/ai.routes";
import { AuthRoutes } from "../modules/auth/auth.routes";
import { BloodRequestRoutes } from "../modules/bloodRequest/bloodRequest.routes";
import { DashboardRoutes } from "../modules/dashboard/dashboard.routes";
import { NotificationRoutes } from "../modules/notification/notification.routes";
import { OtpRoutes } from "../modules/otp/otp.routes";
import { UserRoutes } from "../modules/user/user.routes";

export const router = Router();

const moduleRoutes = [
  { path: "/auth", route: AuthRoutes },
  { path: "/otp", route: OtpRoutes },
  { path: "/user", route: UserRoutes },
  { path: "/blood-request", route: BloodRequestRoutes },
  { path: "/notification", route: NotificationRoutes },
  { path: "/ai", route: AiRoutes },
  { path: "/admin", route: DashboardRoutes },
];

moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});
