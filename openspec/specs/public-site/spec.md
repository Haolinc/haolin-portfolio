# public-site Specification

## Purpose
Defines how visitors reach the portfolio, how its pages get content from the API, and how old links keep working after the move to Cloudflare.

## Requirements

### Requirement: Home page loads content from the API
The home page SHALL show the project cards from `GET /api/projects` and the experience timeline from `GET /api/timeline`, in the order the API returns. While loading it SHALL show placeholders, and if a request fails it SHALL show a short message in that section without breaking the rest of the page.

#### Scenario: API is down
- **WHEN** `GET /api/timeline` fails
- **THEN** the timeline section shows an error message and the hero, projects, and contact sections still render

### Requirement: Project page URL
Each project page SHALL live at `/project?slug=<slug>` and load its content from `GET /api/projects/<slug>`. An unknown slug SHALL show a not found message.

#### Scenario: Open a project
- **WHEN** a visitor opens `/project?slug=job-tracker`
- **THEN** the page shows the Job Tracker hero, overview, key features, walkthrough, and tech stack

#### Scenario: Unknown project
- **WHEN** a visitor opens `/project?slug=nope`
- **THEN** the page shows a project not found message with a link home

### Requirement: Legacy project links redirect
A request for `/<slug>` that matches no static file SHALL redirect permanently (301) to `/project?slug=<slug>` when a project with that slug exists, and SHALL otherwise get the site's 404 page.

#### Scenario: Old link
- **WHEN** a visitor opens `/lilybloom` and that project exists
- **THEN** the response is 301 to `/project?slug=lilybloom`

#### Scenario: Unknown path
- **WHEN** a visitor opens `/not-a-project`
- **THEN** the response is the 404 page with status 404

### Requirement: Project dates
The project page SHALL show "Last page edit" from the project's `updatedAt`, and "Last github commit" from the latest commit of the project's GitHub repository when it has one.

#### Scenario: Project without a GitHub link
- **WHEN** a project has no GitHub URL
- **THEN** only the last page edit date is shown
