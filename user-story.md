# User Story Template

Use this standardized template when creating new backlog items, feature requests, or GitHub Issues for the **SecondChance** platform.

---

## Template

### Title
`[Category] Short descriptive action summary`

### User Story
**As a** `[role — e.g., giver, seeker, registered user, administrator]`  
**I want** `[specific capability or action]`  
**So that** `[measurable benefit or business value]`

### Details and Assumptions
- `[Key assumption, constraint, or dependency]`
- `[Data model, API endpoint, or UI screen affected]`
- `[Security, concurrency, or performance consideration]`

### Acceptance Criteria
```gherkin
Scenario: [Short name of the happy-path scenario]
  Given [initial context or precondition]
  When [action taken by the user or system]
  Then [expected observable outcome]

Scenario: [Short name of the edge-case or error scenario]
  Given [initial context or precondition]
  When [invalid or conflicting action occurs]
  Then [expected graceful error handling outcome]
```

### Labels
Assign exactly one triage label: `new` | `icebox` | `technical debt` | `backlog`

---

## Filled Example

### Title
`[Items] Browse and Claim Free Household Items`

### User Story
**As a** registered SecondChance seeker  
**I want** to browse available household items and claim one safely  
**So that** I can recycle useful items for free without two users claiming the same item at once

### Details and Assumptions
- Items are stored in MongoDB (`secondChance.secondChanceItems`) with a `status` field (`available` or `claimed`) and an integer `version` field.
- Claiming an item requires a valid JWT Bearer token from `/api/secondchance/auth/login`.
- Concurrent claim requests must be resolved atomically via MongoDB `findOneAndUpdate`.

### Acceptance Criteria
```gherkin
Scenario: Claim an available item
  Given I am authenticated and viewing an item with status "available"
  When I submit a claim request to POST /api/secondchance/items/:id/claim
  Then the item status changes to "claimed" with HTTP 200
  And my email is recorded as claimedBy

Scenario: Attempt to claim an already-claimed item concurrently
  Given another user has already claimed the item
  When I submit a claim request for the same item
  Then the API responds with HTTP 409 Conflict
  And the original claimant remains unchanged
```
