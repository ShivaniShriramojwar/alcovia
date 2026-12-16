import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { ROLES } from "../../shared/constants/roles.js";
import { parentController } from "./parent.controller.js";
import { createParentSchema, guardianSchema, listParentsSchema, parentIdParams, parentStudentParams, updateParentSchema } from "./parent.validation.js";

export const parentRouter = Router();
parentRouter.use(authenticate);
parentRouter.get("/", authorize(ROLES.ADMIN), validate(listParentsSchema), parentController.list);
parentRouter.post("/", authorize(ROLES.ADMIN), validate(createParentSchema), parentController.create);
parentRouter.get("/me", authorize(ROLES.PARENT), parentController.me);
parentRouter.get("/:parentId", validate(parentIdParams), parentController.get);
parentRouter.patch("/:parentId", validate(updateParentSchema), parentController.update);
parentRouter.get("/:parentId/children", validate(parentIdParams), parentController.children);
parentRouter.post("/:parentId/students/:studentId", authorize(ROLES.ADMIN), validate(guardianSchema), parentController.associate);
parentRouter.delete("/:parentId/students/:studentId", authorize(ROLES.ADMIN), validate(parentStudentParams), parentController.remove);
