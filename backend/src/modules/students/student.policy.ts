import { isValidObjectId } from "mongoose";

import type { AuthenticationContext } from "../auth/auth.types.js";
import { croRepository } from "../cros/cro.repository.js";
import { parentRepository } from "../parents/parent.repository.js";
import { ROLES } from "../../shared/constants/roles.js";
import { AppError } from "../../shared/errors/AppError.js";
import { studentRepository } from "./student.repository.js";

export const assertCanAccessStudent = async (
  authentication: AuthenticationContext,
  studentProfileId: string,
) => {
  if (!isValidObjectId(studentProfileId)) {
    throw new AppError("Student identifier is invalid", 400, "INVALID_STUDENT_ID");
  }

  const profile = await studentRepository.findById(studentProfileId);
  if (!profile) throw new AppError("Student was not found", 404, "STUDENT_NOT_FOUND");
  if (authentication.role === ROLES.ADMIN) return profile;

  let isAuthorized = authentication.role === ROLES.STUDENT && profile.userId?.equals(authentication.userId) === true;
  if (authentication.role === ROLES.CRO) {
    const cro = await croRepository.findByUserId(authentication.userId);
    isAuthorized = cro !== null && profile.assignedCroId?.equals(cro._id) === true;
  }
  if (authentication.role === ROLES.PARENT) {
    const parent = await parentRepository.findByUserId(authentication.userId);
    isAuthorized = parent !== null && await parentRepository.findGuardian(parent._id.toString(), profile._id.toString()) !== null;
  }

  if (!isAuthorized) {
    throw new AppError("You do not have access to this student", 403, "STUDENT_ACCESS_DENIED");
  }
  return profile;
};
