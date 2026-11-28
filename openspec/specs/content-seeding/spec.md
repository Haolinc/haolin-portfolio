# content-seeding Specification

## Purpose
Moves the portfolio's existing JSON content and images into the database and image storage once, so the new site starts with the same content as the old one.

## Requirements

### Requirement: Generate seed SQL from JSON
The seed tool SHALL read `seed/data/timeline.json` and every `seed/data/projects/*.json` file and produce SQL that replaces all timeline entries and projects with that content. Timeline order SHALL follow the array order, and project order SHALL follow each file's `order` value from highest to lowest, matching the old site.

#### Scenario: Project order matches the old site
- **WHEN** project files have `order` values 5, 4, and 1
- **THEN** the generated rows have sort orders 0, 1, and 2 in that sequence

#### Scenario: Old field name is mapped
- **WHEN** a timeline entry uses the misspelled `comapny` field
- **THEN** the generated row stores it as the company

#### Scenario: Text with quotes
- **WHEN** a description contains a single quote
- **THEN** the generated SQL escapes it and inserts the exact text

### Requirement: Image paths point at stored images
The seed tool SHALL rewrite image paths of the form `/images/<project>/<file>` to `/media/projects/<project>/<file>`, and SHALL upload every file under `seed/images/` to the same key in image storage. The shared fallback image SHALL stay a static file.

#### Scenario: Cover path rewrite
- **WHEN** a project's cover is `/images/job-tracker/cover.png`
- **THEN** the generated row's cover image is `/media/projects/job-tracker/cover.png`

### Requirement: Seeding is repeatable
Running the seed again SHALL leave exactly the seeded content, with no duplicate rows.

#### Scenario: Run twice
- **WHEN** the seed SQL runs twice against the same database
- **THEN** the row counts equal the number of entries and projects in the seed data
