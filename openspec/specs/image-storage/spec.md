# image-storage Specification

## Purpose
Stores images used by projects in object storage, lets the admin upload, list, and delete them, and serves them to the public site with long lived caching.

## Requirements

### Requirement: Upload an image
The system SHALL accept an authenticated `POST /api/admin/images` multipart request with one `file` field and store the file under a new unique key. The response SHALL be 201 with the key and the public URL `/media/<key>`.

#### Scenario: Valid upload
- **WHEN** an admin uploads a 200 KB PNG file
- **THEN** the response is 201 with a key ending in `.png` and a URL starting with `/media/`

#### Scenario: Unsupported type
- **WHEN** an admin uploads a file of type `application/pdf`
- **THEN** the response is 400 with error code `unsupported_image_type` and nothing is stored

#### Scenario: Too large
- **WHEN** an admin uploads an image larger than 5 MB
- **THEN** the response is 413 with error code `image_too_large` and nothing is stored

#### Scenario: Missing file field
- **WHEN** an admin posts a multipart body without a `file` field
- **THEN** the response is 400 with error code `validation_failed`

### Requirement: Allowed image types
The system SHALL accept only PNG, JPEG, GIF, and WebP images.

#### Scenario: GIF is accepted
- **WHEN** an admin uploads an `image/gif` file under the size limit
- **THEN** the response is 201

### Requirement: List and delete images
The system SHALL list stored images with `GET /api/admin/images`, each with key, URL, size, and upload time, and SHALL delete one with `DELETE /api/admin/images/<key>` responding 204. Deleting a key that does not exist SHALL also respond 204.

#### Scenario: Delete then list
- **WHEN** an admin deletes an uploaded image
- **THEN** the image no longer appears in `GET /api/admin/images` and `/media/<key>` responds 404

### Requirement: Serve images publicly
The system SHALL serve a stored image at `GET /media/<key>` with its content type, an ETag, and a cache header allowing browsers to keep it for at least 30 days. Unknown keys SHALL respond 404. A request carrying a matching `If-None-Match` SHALL respond 304.

#### Scenario: Serve a stored image
- **WHEN** a visitor requests `/media/<key>` for a stored PNG
- **THEN** the response is 200 with `Content-Type: image/png` and a `Cache-Control` max age of at least 2592000 seconds

#### Scenario: Browser already has it
- **WHEN** a visitor requests `/media/<key>` with the ETag from a previous response in `If-None-Match`
- **THEN** the response is 304 with no body
