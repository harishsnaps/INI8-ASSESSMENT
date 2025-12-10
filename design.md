# Design Document

## 1. Tech Stack Choices
* **Frontend: React**
    * *Reason:* React's component-based structure makes it easy to build a responsive UI. State management (useState/useEffect) handles the dynamic list of files and upload status efficiently.
* **Backend: Node.js (Express)**
    * *Reason:* Express provides a lightweight framework for building REST APIs. It handles file streams (I/O operations) efficiently, which is critical for a document portal.
* **Database: SQLite**
    * *Reason:* Required for a "local implementation." It requires no server setup and stores data in a single file, making the project easy to share and run.

### Q4: Scaling to 1,000 Users
To support 1,000 concurrent users, I would make these changes:
1.  **Storage:** Move from local disk storage (`uploads/`) to Cloud Object Storage (AWS S3) to handle scale and redundancy.
2.  **Database:** Migrate from SQLite to PostgreSQL for better concurrency and write speeds.
3.  **Authentication:** Implement JWT-based auth to separate user data (currently assumed single-user).

## 2. Architecture Overview
**Frontend (React)** <--> **API Layer (Express)** <--> **Controller Logic**
|--> **SQLite** (Metadata: id, name, size)
|--> **File System** (PDF Storage)

## 3. API Specification
| Endpoint            | Method | Description |
| `/documents/upload` | POST   | Accepts `multipart/form-data`. Validates PDF type. Saves to disk & DB. |
| `/documents`        | GET    | Returns JSON array of file metadata.                                   |
| `/documents/:id`    | GET    | Streams the file data for download.                                    |
| `/documents/:id`    | DELETE | Deletes file from disk and removes record from DB.                     |

## 4. Data Flow
**Upload Process:**
1.  User selects file -> Frontend sends POST request with FormData.
2.  Backend (Multer) validates MIME type (`application/pdf`).
3.  File saved to `uploads/` with a timestamped unique name.
4.  File metadata (original name, path, size) saved to SQLite `documents` table.

**Download Process:**
1.  User clicks download -> Frontend calls GET `/documents/:id`.
2.  Backend looks up the file path in SQLite using the ID.
3.  Backend streams the file to the response using `res.download()`.

## 5. Assumptions
* **Single User:** The system assumes a single user environment (no login required).
* **File Type:** Strictly limited to PDF files.
* **Persistency:** Data persists as long as the `database.sqlite` file and `uploads/` folder remain intact.