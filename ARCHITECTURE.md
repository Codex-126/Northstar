# Northstar Phase 1 architecture

## Data model

Northstar owns semester, course, assignment, subtask, study-block, and syllabus metadata. Google Calendar remains authoritative for external commitments. `calendar_event_refs` stores identity, recurrence, timing, ETag, and course linkage—not a second editable copy of the calendar.

The core ownership chain is `user → semester → course → assignment → subtask → study block`. Every stored timestamp is ISO 8601; display and free-time calculations use the user's IANA timezone. Unique Google event identities and study-block fingerprints make sync and writes idempotent.

## Google Calendar synchronization

1. Authenticate the Northstar user, then begin Google OAuth with calendar read scope. Request calendar write scope only when the user enables approved study-block creation.
2. Fetch the calendar list and a bounded semester window. Store the Google sync token and minimal event references in one transaction after a successful page sequence.
3. Apply incremental changes with the sync token. Upsert by `(user, calendar, event)` and mark missing/canceled events without touching course or assignment records.
4. Treat a `410 Gone` token as a clean resync request, never as a reason to delete academic data.
5. Before creating a study event, search by Northstar fingerprint in extended properties and in `study_blocks`; only write after explicit approval.

Secrets and refresh tokens belong in server-side encrypted storage. They never enter client bundles or AI prompts.

## Recurring class detection

Detection is deterministic and explainable. Candidates must recur on at least three distinct teaching weeks, fall mostly on weekdays, have a stable normalized title, and maintain consistent start time/duration. Confidence increases for course-code patterns, campus locations, academic date bounds, and two-or-more weekly occurrences. It decreases for generic work/club/appointment terms and high timing variance.

Candidates are grouped by Google recurring-event ID first, then by normalized title + start time + duration. The user must confirm each candidate as a course or ignore it. Confirmation links the recurrence; it never duplicates the Google event.

## Phase 1 implementation plan

1. Platform user authentication and protected dashboard.
2. Server-side Google OAuth, token storage, full/incremental sync, error recovery.
3. Recurrence classifier and confirmation queue.
4. Semester/course setup using confirmed calendar links.
5. Dashboard queries for today's schedule, next class, and realistic free windows.
6. Contract tests for sync paging, recurrence grouping, timezone boundaries, deletion handling, and idempotency.

## Current build boundary

This deliverable implements the polished Phase 1 product surface, onboarding flow, persistent schema, and integration design. Its dashboard is explicitly labeled preview data. Live Google Calendar access remains off until Google OAuth credentials and a production redirect URI are configured; the UI does not claim a successful connection or mutate Google data.
