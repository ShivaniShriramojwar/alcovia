import assert from "node:assert/strict";
import { once } from "node:events";
import test, { after, before } from "node:test";

import bcrypt from "bcrypt";
import jsonwebtoken from "jsonwebtoken";
import mongoose from "mongoose";

process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://localhost:27017/alcovia_management_test";
process.env.REDIS_URL = "redis://localhost:6379";
process.env.JWT_ACCESS_SECRET = "management-access-secret-at-least-32-characters";
process.env.JWT_REFRESH_SECRET = "management-refresh-secret-at-least-32-characters";
process.env.AUTH_RATE_LIMIT_MAX = "1000";
process.env.LOG_LEVEL = "silent";

let server;
let baseUrl;
let UserModel;
let users;
let roles;

const request = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, options);
  const body = response.status === 204 ? null : await response.json();
  return { response, body };
};
const jsonHeaders = (accessToken) => ({
  "content-type": "application/json",
  ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
});
const login = async (email, password = "StrongPassword123!") => {
  const result = await request("/api/v1/auth/login", {
    method: "POST", headers: jsonHeaders(), body: JSON.stringify({ email, password }),
  });
  assert.equal(result.response.status, 200, JSON.stringify(result.body));
  return result.body.data.accessToken;
};
const createUser = async (input, passwordHash) => UserModel.create({ ...input, passwordHash, isActive: input.isActive ?? true, isEmailVerified: true });

before(async () => {
  const [{ connectDatabase }, appModule, userModule, roleModule] = await Promise.all([
    import("../dist/config/database.js"), import("../dist/app.js"), import("../dist/modules/users/user.model.js"), import("../dist/shared/constants/roles.js"),
  ]);
  UserModel = userModule.UserModel;
  roles = roleModule.ROLES;
  await connectDatabase();
  await mongoose.connection.dropDatabase();
  const passwordHash = await bcrypt.hash("StrongPassword123!", 10);
  const created = await Promise.all([
    createUser({ name: "Admin", email: "admin@management.test", role: roles.ADMIN }, passwordHash),
    createUser({ name: "Parent One", email: "parent1@management.test", role: roles.PARENT }, passwordHash),
    createUser({ name: "Parent Two", email: "parent2@management.test", role: roles.PARENT }, passwordHash),
    createUser({ name: "Student One", email: "student1@management.test", role: roles.STUDENT }, passwordHash),
    createUser({ name: "Student Two", email: "student2@management.test", role: roles.STUDENT }, passwordHash),
    createUser({ name: "Inactive Student", email: "inactive@management.test", role: roles.STUDENT, isActive: false }, passwordHash),
  ]);
  users = Object.fromEntries(created.map((user) => [user.email, user]));
  server = appModule.app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address === "object");
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise((resolve) => server?.close(resolve));
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test("student, parent and CRO management enforces relationships and assignments", async () => {
  const adminToken = await login("admin@management.test");
  const createStudent = async (firstName, userId) => {
    const result = await request("/api/v1/students", {
      method: "POST", headers: jsonHeaders(adminToken), body: JSON.stringify({ firstName, lastName: "Learner", userId }),
    });
    assert.equal(result.response.status, 201, JSON.stringify(result.body));
    return result.body.data.student;
  };
  const student1 = await createStudent("Student One", users["student1@management.test"]._id.toString());
  const student2 = await createStudent("Student Two", users["student2@management.test"]._id.toString());
  const student3 = await createStudent("Unassigned", undefined);
  await createStudent("Inactive", users["inactive@management.test"]._id.toString());

  const createParent = async (firstName, userId) => {
    const result = await request("/api/v1/parents", {
      method: "POST", headers: jsonHeaders(adminToken), body: JSON.stringify({ firstName, lastName: "Guardian", userId }),
    });
    assert.equal(result.response.status, 201, JSON.stringify(result.body));
    return result.body.data.parent;
  };
  const parent1 = await createParent("Parent One", users["parent1@management.test"]._id.toString());
  const parent2 = await createParent("Parent Two", users["parent2@management.test"]._id.toString());

  const createCro = async (name, email, employeeCode) => {
    const result = await request("/api/v1/cros", {
      method: "POST", headers: jsonHeaders(adminToken),
      body: JSON.stringify({ name, email, employeeCode, password: "CroStrongPassword123!" }),
    });
    assert.equal(result.response.status, 201, JSON.stringify(result.body));
    return result.body.data.cro;
  };
  const cro1 = await createCro("CRO One", "cro1@management.test", "CRO-001");
  const cro2 = await createCro("CRO Two", "cro2@management.test", "CRO-002");

  const assign = await request(`/api/v1/students/${student1._id}/cro`, {
    method: "PUT", headers: jsonHeaders(adminToken), body: JSON.stringify({ croId: cro1._id }),
  });
  assert.equal(assign.response.status, 200, JSON.stringify(assign.body));

  const croToken = await login("cro1@management.test", "CroStrongPassword123!");
  const assigned = await request(`/api/v1/cros/${cro1._id}/students`, { headers: jsonHeaders(croToken) });
  assert.equal(assigned.response.status, 200);
  assert.equal(assigned.body.data.students.length, 1);
  assert.equal(assigned.body.data.students[0]._id, student1._id);

  const croAllowed = await request(`/api/v1/students/${student1._id}`, { headers: jsonHeaders(croToken) });
  assert.equal(croAllowed.response.status, 200);
  const croDenied = await request(`/api/v1/students/${student3._id}`, { headers: jsonHeaders(croToken) });
  assert.equal(croDenied.response.status, 403);

  const associate = async (parentId, studentId) => request(`/api/v1/parents/${parentId}/students/${studentId}`, {
    method: "POST", headers: jsonHeaders(adminToken), body: JSON.stringify({ relationship: "Parent" }),
  });
  assert.equal((await associate(parent1._id, student1._id)).response.status, 201);
  assert.equal((await associate(parent1._id, student2._id)).response.status, 201);
  assert.equal((await associate(parent2._id, student1._id)).response.status, 201);
  const duplicate = await associate(parent1._id, student1._id);
  assert.equal(duplicate.response.status, 409);
  assert.equal(duplicate.body.error.code, "GUARDIAN_ALREADY_EXISTS");

  const parentToken = await login("parent1@management.test");
  const children = await request(`/api/v1/parents/${parent1._id}/children`, { headers: jsonHeaders(parentToken) });
  assert.equal(children.response.status, 200);
  assert.equal(children.body.data.students.length, 2);
  const parentAllowed = await request(`/api/v1/students/${student1._id}`, { headers: jsonHeaders(parentToken) });
  assert.equal(parentAllowed.response.status, 200);
  const parentDenied = await request(`/api/v1/students/${student3._id}`, { headers: jsonHeaders(parentToken) });
  assert.equal(parentDenied.response.status, 403);

  const guardians = await request(`/api/v1/students/${student1._id}/parents`, { headers: jsonHeaders(adminToken) });
  assert.equal(guardians.response.status, 200);
  assert.equal(guardians.body.data.parents.length, 2);

  const studentToken = await login("student1@management.test");
  assert.equal((await request(`/api/v1/students/${student1._id}`, { headers: jsonHeaders(studentToken) })).response.status, 200);
  assert.equal((await request(`/api/v1/students/${student2._id}`, { headers: jsonHeaders(studentToken) })).response.status, 403);

  const reassigned = await request(`/api/v1/students/${student1._id}/cro`, {
    method: "PUT", headers: jsonHeaders(adminToken), body: JSON.stringify({ croId: cro2._id }),
  });
  assert.equal(reassigned.response.status, 200);
  assert.equal(reassigned.body.data.student.assignedCroId, cro2._id);
  assert.equal(reassigned.body.data.student.assignmentHistory.length, 2);
  assert(reassigned.body.data.student.assignmentHistory[0].endedAt);

  const inactive = users["inactive@management.test"];
  const inactiveToken = jsonwebtoken.sign(
    { sub: inactive._id.toString(), role: roles.STUDENT, sid: new mongoose.Types.ObjectId().toString(), type: "access" },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: 300, issuer: "alcovia-api", audience: "alcovia-client" },
  );
  const inactiveAccess = await request("/api/v1/students", { headers: jsonHeaders(inactiveToken) });
  assert.equal(inactiveAccess.response.status, 403);
  assert.equal(inactiveAccess.body.error.code, "ACCOUNT_INACTIVE");
});

test("last active administrator cannot be deactivated", async () => {
  const adminToken = await login("admin@management.test");
  const admin = users["admin@management.test"];
  const result = await request(`/api/v1/users/${admin._id}/active`, {
    method: "PATCH", headers: jsonHeaders(adminToken), body: JSON.stringify({ isActive: false }),
  });
  assert.equal(result.response.status, 409);
  assert.equal(result.body.error.code, "LAST_ACTIVE_ADMIN");
});
