# content-api Specification

## Purpose
Gives the public site and any other client read access to timeline entries and projects stored in the database, in a stable display order.

## Requirements

### Requirement: List timeline entries
The system SHALL return all timeline entries from `GET /api/timeline` as a JSON array, ordered by sort order ascending and then by id ascending. Each entry SHALL include id, company, title, location, date range, duties, skills, and sort order.

#### Scenario: Entries come back in display order
- **WHEN** the database holds entries with sort orders 2, 0, and 1
- **THEN** `GET /api/timeline` responds 200 with the entries ordered 0, 1, 2

#### Scenario: No entries yet
- **WHEN** the database holds no timeline entries
- **THEN** `GET /api/timeline` responds 200 with an empty array

### Requirement: List project summaries
The system SHALL return all projects from `GET /api/projects` as a JSON array of summaries ordered by sort order ascending and then by id ascending. A summary SHALL include id, slug, title, subtitle, description, tech stack, cover image, in development flag, and sort order, and SHALL NOT include the overview, key features, or walkthrough.

#### Scenario: Summaries leave out long content
- **WHEN** a project with key features and a walkthrough exists
- **THEN** its entry in `GET /api/projects` has no key features, walkthrough, or overview fields

### Requirement: Get one project by slug
The system SHALL return the full project for `GET /api/projects/<slug>`, including overview, live and GitHub links, key features, walkthrough, and the time it was last updated.

#### Scenario: Project exists
- **WHEN** a project with slug `job-tracker` exists
- **THEN** `GET /api/projects/job-tracker` responds 200 with the full project and an `updatedAt` timestamp

#### Scenario: Project does not exist
- **WHEN** no project has slug `missing`
- **THEN** `GET /api/projects/missing` responds 404 with a JSON error body

### Requirement: Consistent error responses
Every API error SHALL respond with a JSON body of the form `{ "error": { "code": string, "message": string } }`, plus `details` for validation errors. Unexpected failures SHALL respond 500 without exposing internal error text.

#### Scenario: Unknown API route
- **WHEN** a client calls `GET /api/does-not-exist`
- **THEN** the response is 404 with error code `not_found`

#### Scenario: Unexpected failure
- **WHEN** the database throws while handling a request
- **THEN** the response is 500 with error code `internal_error` and a generic message
