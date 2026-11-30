import { Router } from "express";
import { multerUpload } from "../../config/multer.config";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import { UserControllers } from "./user.controller";
import { Role } from "./user.interface";
import { UserValidation } from "./user.validation";

const router = Router();

router.post(
  "/register",
  multerUpload.single("picture"),
  validateRequest(UserValidation.createUserZodSchema),
  UserControllers.registerUser
);

router.get("/donors/nearby", UserControllers.getNearbyDonors);

router.get(
  "/me",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  UserControllers.getMe
);

router.patch(
  "/me",
  checkAuth(Role.USER, Role.ADMIN, Role.SUPER_ADMIN),
  multerUpload.single("picture"),
  validateRequest(UserValidation.updateMyProfileZodSchema),
  UserControllers.updateMe
);

router.get(
  "/",
  checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
  UserControllers.getAllUsers
);

router.get(
  "/:id",
  checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
  UserControllers.getSingleUser
);

router.patch(
  "/:id",
  checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
  multerUpload.single("picture"),
  validateRequest(UserValidation.adminUpdateUserZodSchema),
  UserControllers.updateUser
);

router.delete(
  "/:id",
  checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
  UserControllers.deleteUser
);

export const UserRoutes = router;
