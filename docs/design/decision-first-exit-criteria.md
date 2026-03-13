# Decision-First Exit Criteria

> Internal design document for contributors. This defines the invariants that Epochler must maintain to be considered ready for autonomous ML experimentation.

The product is only considered ready for autonomous use when all of the following stay true:

- Structured decisions are the only approval path for dataset, preprocessing, model, evaluation, target, and post-run recommendations.
- The frontend renders backend-computed `readiness`, `next_actions`, `decisions`, and phase state directly without reconstructing hidden state from assistant prose.
- There is always at least one forward action unless the user explicitly finalizes or stops the workflow.
- Execution runs inside per-run isolated Python environments with scrubbed environment variables and persisted dependency locks.
- Phase outputs are validated as structured payloads before they become state.
- Reusable artifacts are fingerprinted, root-validated, and versioned.
- Every completed run produces a first-class post-run recommendation decision.
- The automated test suite covers:
  - decision approval to readiness progression
  - reusable phase progression into training
  - versioned artifact persistence for a real runner execution

Manual verification before release:

1. Create a new conversation and point the planner at a dataset path.
2. Approve dataset, preprocessing, evaluation, model, and target decisions.
3. Run preprocessing, then run training/evaluation.
4. Confirm the workspace shows reusable artifacts and a post-run recommendation.
5. Revise one approved decision and confirm downstream phases invalidate cleanly.
6. Rerun and either finalize or keep iterating without entering a dead-end state.
