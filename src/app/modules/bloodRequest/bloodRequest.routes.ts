import { Router } from "express";
import { multerUpload } from "../../config/multer.config";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import { Role } from "../user/user.interface";
import { BloodRequestControllers } from "./bloodRequest.controller";
import { BloodRequestValidation } from "./bloodRequest.validation";

const router = Router();

router.post(
  "/",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  multerUpload.single("attachment"),
  validateRequest(BloodRequestValidation.createBloodRequestZodSchema),
  BloodRequestControllers.createBloodRequest
);

router.get("/", BloodRequestControllers.getAllBloodRequests);

router.get(
  "/my-requests",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  BloodRequestControllers.getMyBloodRequests
);

router.get(
  "/:id",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  BloodRequestControllers.getSingleBloodRequest
);

router.patch(
  "/:id",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  multerUpload.single("attachment"),
  validateRequest(BloodRequestValidation.updateBloodRequestZodSchema),
  BloodRequestControllers.updateBloodRequest
);

router.patch(
  "/:id/review",
  checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(BloodRequestValidation.reviewBloodRequestZodSchema),
  BloodRequestControllers.reviewBloodRequest
);

router.delete(
  "/:id",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  BloodRequestControllers.deleteBloodRequest
);

export const BloodRequestRoutes = router;
