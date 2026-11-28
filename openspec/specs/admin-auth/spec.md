# admin-auth Specification

## Purpose
Keeps every admin page and admin endpoint behind Cloudflare Access, and makes the Worker verify the Access token itself so the API stays protected even when called directly.

## Requirements

### Requirement: Admin endpoints need a valid Access token
Every request under `/api/admin/` SHALL carry a Cloudflare Access token in the `Cf-Access-Jwt-Assertion` header or the `CF_Authorization` cookie. The system SHALL accept the token only when its signature matches the team's Access signing keys, its audience matches the configured application audience, its issuer is the configured team domain, and it has not expired.

#### Scenario: No token
- **WHEN** a request to `POST /api/admin/projects` has no Access header or cookie
- **THEN** the response is 401 with error code `unauthorized` and no data changes

#### Scenario: Wrong audience
- **WHEN** the token is signed by the team's key but its audience belongs to another application
- **THEN** the response is 401 with error code `unauthorized`

#### Scenario: Expired token
- **WHEN** the token's expiry is in the past
- **THEN** the response is 401 with error code `unauthorized`

#### Scenario: Valid token
- **WHEN** the token is valid
- **THEN** the request reaches the admin handler

### Requirement: Who is signed in
The system SHALL return the signed in admin's email from `GET /api/admin/session`.

#### Scenario: Session lookup
- **WHEN** an admin with a valid token for `owner@example.com` calls `GET /api/admin/session`
- **THEN** the response is 200 with `{ "email": "owner@example.com" }`

### Requirement: Local development bypass
The system SHALL skip token checks only when the `ADMIN_AUTH_DISABLED` setting is exactly `"true"`, and SHALL then treat the caller as a fixed local developer email. The setting SHALL NOT be present in the deployed configuration.

#### Scenario: Bypass enabled locally
- **WHEN** `ADMIN_AUTH_DISABLED` is `"true"` and a request has no token
- **THEN** the request reaches the admin handler

#### Scenario: Any other value keeps auth on
- **WHEN** `ADMIN_AUTH_DISABLED` is `"1"` and a request has no token
- **THEN** the response is 401

### Requirement: Misconfiguration fails closed
The system SHALL respond 500 with error code `auth_not_configured` to admin requests when the team domain or audience setting is missing and the bypass is not enabled.

#### Scenario: Audience not set
- **WHEN** the audience setting is empty and the bypass is off
- **THEN** admin requests respond 500 with `auth_not_configured`
