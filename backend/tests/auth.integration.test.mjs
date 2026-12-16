import assert from "node:assert/strict";
import { once } from "node:events";
import test, { after, before } from "node:test";

import bcrypt from "bcrypt";
import express from "express";
import jsonwebtoken from "jsonwebtoken";
import mongoose from "mongoose";

process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://localhost:27017/alcovia_auth_test";
process.env.REDIS_URL = "redis://localhost:6379";
process.env.JWT_ACCESS_SECRET = "integration-access-secret-at-least-32-characters";
process.env.JWT_REFRESH_SECRET = "integration-refresh-secret-at-least-32-characters";
process.env.AUTH_RATE_LIMIT_MAX = "1000";
process.env.LOG_LEVEL = "silent";

let baseUrl;
let server;
let policyBaseUrl;
let policyServer;
let UserModel;
let RefreshSessionModel;
let StudentProfileModel;
let ParentProfileModel;
let StudentGuardianModel;
let CroProfileModel;
let roles;
let users;

const start = async (application) => {
  const httpServer = application.listen(0, "127.0.0.1");
  await once(httpServer, "listening");
  const address = httpServer.address();
  assert(address && typeof address === "object");
  return { server: httpServer, url: `http://127.0.0.1:${address.port}` };
};

const cookieFrom = (response) => {
  const header = response.headers.getSetCookie?.()[0] ?? response.headers.get("set-cookie");
  assert(header, "Expected a refresh-token cookie");
  return header.split(";", 1)[0];
};

const responseJson = async (response) => {
  const body = await response.json();
  return { response, body };
};

const login = async (email, password = "StrongPassword123!") => {
  const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = await response.json();
  return { response, body, cookie: response.ok ? cookieFrom(response) : undefined };
};

before(async () => {
  const [{ connectDatabase }, appModule, userModule, sessionModule, studentModule, parentModule, guardianModule, croModule, roleModule] = await Promise.all([
    import("../dist/config/database.js"),
    import("../dist/app.js"),
    import("../dist/modules/users/user.model.js"),
    import("../dist/modules/auth/refreshSession.model.js"),
    import("../dist/modules/students/student.model.js"),
    import("../dist/modules/parents/parent.model.js"),
    import("../dist/modules/parents/studentGuardian.model.js"),
    import("../dist/modules/cros/cro.model.js"),
    import("../dist/shared/constants/roles.js"),
  ]);
  UserModel = userModule.UserModel;
  RefreshSessionModel = sessionModule.RefreshSessionModel;
  StudentProfileModel = studentModule.StudentProfileModel;
  ParentProfileModel = parentModule.ParentProfileModel;
  StudentGuardianModel = guardianModule.StudentGuardianModel;
  CroProfileModel = croModule.CroProfileModel;
  roles = roleModule.ROLES;

  await connectDatabase();
  await mongoose.connection.dropDatabase();
  const passwordHash = await bcrypt.hash("StrongPassword123!", 10);
  const created = await UserModel.create([
    { name: "Admin", email: "admin@alcovia.test", passwordHash, role: roles.ADMIN, isActive: true, isEmailVerified: true },
    { name: "CRO", email: "cro@alcovia.test", passwordHash, role: roles.CRO, isActive: true, isEmailVerified: true },
    { name: "Parent", email: "parent@alcovia.test", passwordHash, role: roles.PARENT, isActive: true, isEmailVerified: true },
    { name: "Student", email: "student@alcovia.test", passwordHash, role: roles.STUDENT, isActive: true, isEmailVerified: true },
    { name: "Other Student", email: "other.student@alcovia.test", passwordHash, role: roles.STUDENT, isActive: true, isEmailVerified: true },
    { name: "Inactive", email: "inactive@alcovia.test", passwordHash, role: roles.STUDENT, isActive: false, isEmailVerified: true },
  ]);
  users = Object.fromEntries(created.map((user) => [user.email, user]));

  const running = await start(appModule.app);
  server = running.server;
  baseUrl = running.url;

  const [{ requestId }, { httpLogger }, { authenticate }, { authorize }, { errorHandler }, { notFound }, policyModule] = await Promise.all([
    import("../dist/middleware/requestId.js"),
    import("../dist/shared/logger/logger.js"),
    import("../dist/middleware/authenticate.js"),
    import("../dist/middleware/authorize.js"),
    import("../dist/middleware/errorHandler.js"),
    import("../dist/middleware/notFound.js"),
    import("../dist/modules/students/student.policy.js"),
  ]);
  const policyApp = express();
  policyApp.use(requestId, httpLogger);
  policyApp.get("/roles/admin", authenticate, authorize(roles.ADMIN), (_request, response) => response.json({ success: true }));
  policyApp.get("/roles/cro", authenticate, authorize(roles.CRO), (_request, response) => response.json({ success: true }));
  policyApp.get("/roles/parent", authenticate, authorize(roles.PARENT), (_request, response) => response.json({ success: true }));
  policyApp.get("/roles/student", authenticate, authorize(roles.STUDENT), (_request, response) => response.json({ success: true }));
  policyApp.get("/students/:studentId", authenticate, async (request, response) => {
    const profile = await policyModule.assertCanAccessStudent(request.auth, request.params.studentId);
    response.json({ success: true, studentProfileId: profile._id.toString() });
  });
  policyApp.use(notFound, errorHandler);
  const policyRunning = await start(policyApp);
  policyServer = policyRunning.server;
  policyBaseUrl = policyRunning.url;
});

after(async () => {
  await Promise.all([
    new Promise((resolve) => server?.close(resolve)),
    new Promise((resolve) => policyServer?.close(resolve)),
  ]);
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test("authentication lifecycle and failure scenarios", async () => {
  const valid = await login("  ADMIN@ALCOVIA.TEST  ");
  assert.equal(valid.response.status, 200);
  assert.equal(valid.body.data.user.email, "admin@alcovia.test");
  assert.equal(valid.body.data.user.passwordHash, undefined);
  assert.equal(valid.body.data.refreshToken, undefined);
  assert(valid.body.data.accessToken);

  const current = await responseJson(await fetch(`${baseUrl}/api/v1/auth/me`, {
    headers: { authorization: `Bearer ${valid.body.data.accessToken}` },
  }));
  assert.equal(current.response.status, 200);
  assert.equal(current.body.data.user.role, roles.ADMIN);

  const invalidPassword = await login("admin@alcovia.test", "wrong-password");
  assert.equal(invalidPassword.response.status, 401);
  assert.equal(invalidPassword.body.error.code, "INVALID_CREDENTIALS");

  const unknown = await login("unknown@alcovia.test");
  assert.equal(unknown.response.status, 401);
  assert.equal(unknown.body.error.code, "INVALID_CREDENTIALS");

  const inactive = await login("inactive@alcovia.test");
  assert.equal(inactive.response.status, 403);
  assert.equal(inactive.body.error.code, "ACCOUNT_INACTIVE");

  const missing = await responseJson(await fetch(`${baseUrl}/api/v1/auth/me`));
  assert.equal(missing.response.status, 401);
  assert.equal(missing.body.error.code, "AUTHENTICATION_REQUIRED");

  const invalid = await responseJson(await fetch(`${baseUrl}/api/v1/auth/me`, {
    headers: { authorization: "Bearer invalid.token.value" },
  }));
  assert.equal(invalid.response.status, 401);
  assert.equal(invalid.body.error.code, "INVALID_TOKEN");

  const inactiveUser = users["inactive@alcovia.test"];
  const expiredToken = jsonwebtoken.sign(
    { sub: inactiveUser._id.toString(), role: inactiveUser.role, sid: new mongoose.Types.ObjectId().toString(), type: "access" },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: -1, issuer: "alcovia-api", audience: "alcovia-client" },
  );
  const expired = await responseJson(await fetch(`${baseUrl}/api/v1/auth/me`, {
    headers: { authorization: `Bearer ${expiredToken}` },
  }));
  assert.equal(expired.response.status, 401);
  assert.equal(expired.body.error.code, "TOKEN_EXPIRED");

  const inactiveToken = jsonwebtoken.sign(
    { sub: inactiveUser._id.toString(), role: inactiveUser.role, sid: new mongoose.Types.ObjectId().toString(), type: "access" },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: 300, issuer: "alcovia-api", audience: "alcovia-client" },
  );
  const inactiveAccess = await responseJson(await fetch(`${baseUrl}/api/v1/auth/me`, {
    headers: { authorization: `Bearer ${inactiveToken}` },
  }));
  assert.equal(inactiveAccess.response.status, 403);
  assert.equal(inactiveAccess.body.error.code, "ACCOUNT_INACTIVE");

  const rotating = await login("cro@alcovia.test");
  const refreshedResponse = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
    method: "POST",
    headers: { cookie: rotating.cookie },
  });
  const refreshedBody = await refreshedResponse.json();
  const rotatedCookie = cookieFrom(refreshedResponse);
  assert.equal(refreshedResponse.status, 200);
  assert(refreshedBody.data.accessToken);
  assert.notEqual(rotatedCookie, rotating.cookie);

  const reused = await responseJson(await fetch(`${baseUrl}/api/v1/auth/refresh`, {
    method: "POST",
    headers: { cookie: rotating.cookie },
  }));
  assert.equal(reused.response.status, 401);
  assert.equal(reused.body.error.code, "REFRESH_TOKEN_REUSED");

  const revokedFamily = await responseJson(await fetch(`${baseUrl}/api/v1/auth/refresh`, {
    method: "POST",
    headers: { cookie: rotatedCookie },
  }));
  assert.equal(revokedFamily.response.status, 401);
  assert.equal(revokedFamily.body.error.code, "REFRESH_TOKEN_REUSED");

  const logoutLogin = await login("parent@alcovia.test");
  const logout = await fetch(`${baseUrl}/api/v1/auth/logout`, { method: "POST", headers: { cookie: logoutLogin.cookie } });
  assert.equal(logout.status, 204);
  const afterLogout = await responseJson(await fetch(`${baseUrl}/api/v1/auth/refresh`, {
    method: "POST",
    headers: { cookie: logoutLogin.cookie },
  }));
  assert.equal(afterLogout.response.status, 401);

  const revocable = await login("student@alcovia.test");
  const claims = jsonwebtoken.decode(revocable.body.data.accessToken);
  const revoke = await fetch(`${baseUrl}/api/v1/auth/sessions/${claims.sid}`, {
    method: "DELETE",
    headers: { authorization: `Bearer ${revocable.body.data.accessToken}` },
  });
  assert.equal(revoke.status, 204);
  const afterRevoke = await responseJson(await fetch(`${baseUrl}/api/v1/auth/refresh`, {
    method: "POST",
    headers: { cookie: revocable.cookie },
  }));
  assert.equal(afterRevoke.response.status, 401);
  assert.equal(await RefreshSessionModel.countDocuments({ tokenHash: { $exists: true } }) > 0, true);
});

test("RBAC and relationship-backed student authorization", async () => {
  const tokens = {};
  for (const [role, email] of Object.entries({
    admin: "admin@alcovia.test",
    cro: "cro@alcovia.test",
    parent: "parent@alcovia.test",
    student: "student@alcovia.test",
  })) {
    const result = await login(email);
    assert.equal(result.response.status, 200);
    tokens[role] = result.body.data.accessToken;
    const allowed = await fetch(`${policyBaseUrl}/roles/${role}`, {
      headers: { authorization: `Bearer ${tokens[role]}` },
    });
    assert.equal(allowed.status, 200);
  }

  const forbiddenRole = await fetch(`${policyBaseUrl}/roles/admin`, {
    headers: { authorization: `Bearer ${tokens.cro}` },
  });
  assert.equal(forbiddenRole.status, 403);

  const croProfile = await CroProfileModel.create({ userId: users["cro@alcovia.test"]._id, employeeCode: "AUTH-CRO" });
  const parentProfile = await ParentProfileModel.create({ userId: users["parent@alcovia.test"]._id, firstName: "Test", lastName: "Parent" });
  const assignedProfile = await StudentProfileModel.create({
    userId: users["student@alcovia.test"]._id,
    firstName: "Test",
    lastName: "Student",
    assignedCroId: croProfile._id,
  });
  const unassignedProfile = await StudentProfileModel.create({
    userId: users["other.student@alcovia.test"]._id,
    firstName: "Other",
    lastName: "Student",
  });
  await StudentGuardianModel.create({ studentId: assignedProfile._id, parentId: parentProfile._id, relationship: "Parent" });

  for (const role of ["admin", "cro", "parent", "student"]) {
    const allowed = await fetch(`${policyBaseUrl}/students/${assignedProfile._id}`, {
      headers: { authorization: `Bearer ${tokens[role]}` },
    });
    assert.equal(allowed.status, 200, `${role} should access the related student`);
  }

  for (const role of ["cro", "parent", "student"]) {
    const denied = await responseJson(await fetch(`${policyBaseUrl}/students/${unassignedProfile._id}`, {
      headers: { authorization: `Bearer ${tokens[role]}` },
    }));
    assert.equal(denied.response.status, 403, `${role} should not access an unrelated student`);
    assert.equal(denied.body.error.code, "STUDENT_ACCESS_DENIED");
  }
});
