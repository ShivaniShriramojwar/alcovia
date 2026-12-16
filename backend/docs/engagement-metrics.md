# Engagement data and metrics

Meaningful activities are immutable and deduplicated by `idempotencyKey`. Daily summaries are maintained per student and Asia/Kolkata calendar date when an activity is recorded.

- Total duration: sum of validated completed-study durations.
- Total/completed study sessions: counts of started/completed study events.
- Completed question sessions: count of question-flow completion events.
- Study days: distinct days with positive completed-study duration.
- Average duration: total completed duration divided by completed study sessions.
- Last meaningful activity: latest activity timestamp.
- Current streak: consecutive Asia/Kolkata study dates ending today or yesterday.
- Weekly trend: seven daily summary buckets.

Inactivity is recorded once per inactivity period. New meaningful activity clears the inactive state and emits a resumed event.
