# content-admin Specification

## Purpose
Lets the site owner create, edit, and delete timeline entries and projects through an admin page and API, with validation that keeps stored content well formed.

## Requirements

### Requirement: Manage timeline entries
The system SHALL let an authenticated admin create a timeline entry with `POST /api/admin/timeline`, replace one with `PUT /api/admin/timeline/<id>`, and delete one with `DELETE /api/admin/timeline/<id>`. Create SHALL respond 201 with the stored entry, update SHALL respond 200 with the stored entry, and delete SHALL respond 204.

#### Scenario: Create an entry
- **WHEN** an admin posts a valid timeline entry
- **THEN** the response is 201 with the entry and its new id, and it appears in `GET /api/timeline`

#### Scenario: Update a missing entry
- **WHEN** an admin sends `PUT /api/admin/timeline/999` and no entry has id 999
- **THEN** the response is 404 with error code `not_found`

#### Scenario: Delete an entry
- **WHEN** an admin deletes an existing entry
- **THEN** the response is 204 and the entry no longer appears in `GET /api/timeline`

#### Scenario: Delete a missing entry
- **WHEN** an admin deletes an entry id that does not exist
- **THEN** the response is 404 with error code `not_found`

### Requirement: Manage projects
The system SHALL let an authenticated admin create a project with `POST /api/admin/projects`, replace one with `PUT /api/admin/projects/<id>`, and delete one with `DELETE /api/admin/projects/<id>`, with the same status codes as timeline entries. Each save SHALL set the project's last updated time to the current time.

#### Scenario: Update changes the last updated time
- **WHEN** an admin updates a project
- **THEN** `GET /api/projects/<slug>` returns an `updatedAt` at or after the time of the update

#### Scenario: Rename a slug
- **WHEN** an admin updates a project and changes its slug from `old` to `new`
- **THEN** `GET /api/projects/new` returns the project and `GET /api/projects/old` responds 404

### Requirement: Validate admin input
The system SHALL reject a create or update request with 400 and error code `validation_failed` when the body is not JSON or breaks a rule, and SHALL list each broken field in `details`. Rules SHALL include required non-empty text fields, slugs made of lowercase letters, digits, and single hyphens, valid http or https URLs for links, and whole number sort orders. A non numeric id in the path SHALL also respond 400.

#### Scenario: Missing required field
- **WHEN** an admin posts a project without a title
- **THEN** the response is 400 with `validation_failed` and a detail naming the `title` field

#### Scenario: Invalid slug
- **WHEN** an admin posts a project with slug `Job Tracker`
- **THEN** the response is 400 with `validation_failed` and a detail naming the `slug` field

#### Scenario: Body is not JSON
- **WHEN** an admin posts a body that is not valid JSON
- **THEN** the response is 400 with `validation_failed`

### Requirement: Unique project slugs
The system SHALL reject a create or update that would give two projects the same slug with 409 and error code `slug_taken`.

#### Scenario: Duplicate slug on create
- **WHEN** a project with slug `lilybloom` exists and an admin creates another with slug `lilybloom`
- **THEN** the response is 409 with `slug_taken`

### Requirement: Admin page
The site SHALL provide an admin page at `/admin` that lists timeline entries, projects, and images, and offers forms to create, edit, and delete each, showing validation errors returned by the API next to the form.

#### Scenario: Edit a project from the admin page
- **WHEN** the owner opens `/admin`, edits a project title, and saves
- **THEN** the list shows the new title and the public project page shows it on next load
