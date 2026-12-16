# Adaptive question flow architecture

Questions are reusable, versioned records. A flow version stores an ordered snapshot of question IDs and deterministic branches. Publishing makes that version immutable; later edits create a new version, while existing sessions retain their assigned `flowId` and `flowVersion`.

The server validates every answer, records it once, and evaluates the next question from stored answers. Clients never provide a trusted next-question ID. Branches are typed AND/OR groups and are checked for circular paths before publication. Sessions and responses are scoped through the existing student relationship policy.
