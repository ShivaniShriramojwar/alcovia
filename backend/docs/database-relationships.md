# Alcovia profile relationships

`users` stores authentication identity only: credentials, role, activation state and login metadata. Role-specific business data lives in separate profile collections.

- `students.userId` optionally references one `users` record with role `STUDENT`. It is sparse and unique, allowing a student profile to exist before login activation.
- `parents.userId` optionally references one `users` record with role `PARENT`. It is also sparse and unique.
- `cros.userId` references one `users` record with role `CRO`. Admin provisioning creates the identity and profile together.
- `students.assignedCroId` optionally references one current `cros` profile. This enforces one current CRO while a CRO can appear on many students.
- `studentguardians` is the many-to-many join between `students` and `parents`. Its compound unique index prevents duplicate relationships while allowing multiple children per parent and multiple guardians per student.
- `students.assignmentHistory` records CRO assignment/reassignment periods, the acting admin identity, and end times without duplicating CRO profile data.

Authorization always starts from the authenticated `User` ID, resolves its role profile, and then verifies the stored relationship. Client-supplied IDs are never accepted as proof of ownership.
