# ResumeIQ — MERN AI Resume Builder & Analyzer

A production-grade MERN stack application built with React, Vite, TypeScript, Express, MongoDB/Mongoose, JWT cookies, double-submit CSRF protection, and OpenAI-compatible AI suggestions and resume rewriting.

---

## 🌟 Key Features

### 1. Complete Email & Password Authentication
- **Dedicated Account Credentials**: Users register with their email address and create a password specifically for ResumeIQ (minimum 10 characters).
- **Zero Third-Party Dependency**: Google OAuth is completely optional; full access is provided directly via email and password.
- **Security & Privacy Safeguards**:
  - Passwords hashed using bcrypt (12 salt rounds); plain-text passwords are never stored.
  - Explanatory security notice ensures users never input their personal Gmail/email inbox passwords.
  - Interactive password visibility toggle and real-time password length validation.
- **Server-Side Session Security**:
  - `resumeiq_token`: Secure `HttpOnly` JWT cookie for session authentication.
  - `resumeiq_csrf`: Double-submit CSRF cookie matched against the `X-CSRF-Token` header for all state-mutating requests (`POST`, `PUT`, `DELETE`).
- **Brute-Force Rate Limiting**:
  - Authentication routes: 25 attempts / 15 minutes.
  - General API: 300 requests / 15 minutes.
  - AI & File Upload routes: 40 requests / 15 minutes.

### 2. Privacy & Data-Deletion Controls (GDPR / CCPA)
- **Strict User Isolation**: Resumes and uploads are scoped to the authenticated user ID and inaccessible to other users.
- **Data Portability (GDPR Article 20)**: Download a complete machine-readable JSON archive of all account data and saved resumes (`GET /api/auth/export-data`).
- **Right to Be Forgotten (GDPR Article 17)**: Cascade deletion permanently erases the user account, credentials, and all associated resume documents (`DELETE /api/auth/account`).
- **In-Memory File Processing**: Uploaded documents are parsed in memory buffers and never written to permanent disk storage.

### 3. Professional Resume Management & Export
- **Comprehensive CRUD Builder**: Full editing for profile, summary, experience, bullets, education, skills, and projects.
- **5 Professional Templates**:
  - **ATS Classic**: Single-column clean serif layout optimized for automated applicant tracking systems.
  - **Modern Teal**: Contemporary design with teal header accent and refined sans-serif typography.
  - **Minimal Charcoal**: Minimalist monochrome layout with clean lines.
  - **Executive Navy**: Premium two-column layout with sidebar and navy accents.
  - **Tech Violet**: Modern engineering layout with violet tags and monospace skill badges.
- **Reliable Multi-Format Export**:
  - Genuine DOCX export matching all 5 templates generated using the `docx` library.
  - Client-side vector PDF generation via `jspdf` and `html2canvas` with print stylesheet support.
- **Multimodal Document Ingestion & OCR**:
  - Direct text-stream extraction for text-based PDF and DOCX files.
  - Automatic OCR fallback for scanned or image-based PDFs using `pdf-to-img` and `tesseract.js`.
  - Native support for image resume formats (PNG, JPG, JPEG, WEBP) with magic-byte security verification.

### 4. Transparent ATS Scoring & AI Optimization
- **Deterministic 6-Category Rubric**:
  - Formatting & Structure
  - Resume Length & Density
  - Action Verbs (29 verified power verbs)
  - Measurable Metrics (numbers, percentages, dollar values)
  - Contact Information Completeness
  - Section Completeness
- **Job Description Keyword Matching**: Computes match percentage and displays matched vs. missing keywords.
- **User-Approved AI Bullet Rewriting**: Enhances bullet points using the STAR methodology with quantifiable impact prompts (`[X%]`), requiring user approval before applying changes.
### 5. Location-Based Job Recommendations & Matching
- **Verified Real Job Aggregation**:
  - Live vacancy aggregation from official public job feeds (**Remotive API** and **Arbeitnow API**) with zero API key requirement out of the box.
  - Optional enterprise integration with **Adzuna API** for international job listings with localized salary ranges and direct application tracking.
  - 15-minute in-memory caching to respect third-party quotas and reduce latency.
  - Honest fallback with pre-populated deep search links to legitimate search platforms (**LinkedIn**, **Indeed**, **Google Jobs**, and **Wellfound**). Never fabricates job postings, companies, or salaries.
- **Explainable Match Scoring**:
  - Compares user's resume skills, experience level, preferred role, and location against actual vacancy requirements.
  - Displays match percentage (0–100%), highlighted matching skills, missing skills, role fit, and actionable tips for resume enhancement.
- **Privacy-First Location Preferences**:
  - Configurable preferred city, state, country, search radius (miles), and employment modes (Remote, Hybrid, On-site).
  - Optional browser geolocation permission: automatically reverse-geocodes coordinates to city/country via Nominatim OpenStreetMap; **precise GPS coordinates are never stored**.
  - Users can edit, update, or reset saved preferences at any time.
- **Saved / Bookmarked Jobs**:
  - Full user isolation for bookmarks: users can save, browse, and remove saved opportunities with one click.
  - Direct links to original job postings for authentic applications.

### 6. AI Skill Gap Analysis, Personalized Learning Roadmap & Resume Improvement
- **Personalized 4-Way Skill Gap Matrix**:
  - Analyzes verified resume skills against requirements of target role or live job descriptions.
  - Classifies every competency into:
    1. **Demonstrated in Resume**: Fully evidenced with verified experience.
    2. **Not Demonstrated in Resume**: Missing from resume without assumptions of actual lack; user can confirm their real proficiency (`confirmed_known`, `learning`, `want_to_learn`).
    3. **Partially Demonstrated**: Present in skills list or brief mention, but lacks depth or measurable impact.
    4. **Optional / Competitive Advantage**: Valuable bonus skills that differentiate candidates for the role.
  - Explains why each skill matters, which job requirements demand it, specific evidence gaps, recommended proficiency levels, and essential vs. beneficial criticality.
- **Personalized Learning Recommendations & Knowledge Quizzes**:
  - Curated learning paths featuring official documentation (React.dev, MDN, TypeScript, Node.js, Python, AWS, Docker, MongoDB, etc.) and free high-quality tutorials.
  - Hands-on exercises, practice tasks, step-by-step checklists, and clearly labeled time estimates.
  - Interactive multi-choice assessments with immediate feedback and detailed answer explanations.
- **Dynamic Weekly Learning Roadmap**:
  - Adaptable multi-week milestones generated from target role, available study hours/week, and experience level.
  - Checkable topics with three-state progress tracking (`not_started`, `in_progress`, `completed`).
  - Saved to MongoDB with strict user ownership and live recalculation of completion percentage.
- **Practical Portfolio Projects**:
  - Tangible project recommendations for every missing skill with clear objectives, required features, suggested tech stacks, step-by-step implementation, testing/deployment suggestions, and GitHub README structure with demo evidence guidance.
  - Trackable project status (`planned`, `in_progress`, `completed`) with optional repository URL and live demo URL attachment.
- **Ethical Resume Improvement & Dynamic ATS Re-Scoring**:
  - "Ready to Add to Resume?" validation requiring practical knowledge or project evidence.
  - Never invents credentials or adds unverified skills automatically.
  - Suggests quantifiable STAR bullet points with fillable metric prompts (`[X%]`).
  - Review, edit, and approve workflow: approved bullets are appended to the user's active resume and the ATS score is immediately re-scored and updated.
- **Career Growth Dashboard & Job Recommendations Integration**:
  - Real-time overview of target ATS score, roadmap completion %, confirmed skills, active projects, and pending bullet approvals.
  - In Job Recommendations: distinguishes jobs the user can "Target Now" from roles "Unlocked After Learning", detailing the specific missing skills required to unlock each position and providing a 1-click button to launch the corresponding roadmap.

### 7. Unified Resume Intelligence System (Tri-View Architecture)
- **Shared Resume Model & Persistence**:
  - **Resume Analyzer**, **Recommended Jobs**, and **Career Growth** are three connected views of one shared resume intelligence system.
  - Any resume created in the builder or uploaded (PDF, DOCX, or scanned OCR image) is persisted in the `Resume` collection with its origin source (`builder` or `upload`) and raw text.
  - Users can select and switch their active resume from the persistent `SharedResumeBar` dropdown on any view, with the selection synchronized to `user.activeResumeId`.
- **Intelligent Caching & Dynamic Invalidation**:
  - `ResumeAnalysis` collection stores deterministic ATS scores, 6-category rubric breakdowns, demonstrated skills, missing keywords, strengths, weaknesses, and unevidenced skills alongside a SHA-256 `contentHash`.
  - When a resume is edited or saved in the Resume Builder, stale analysis caches are automatically marked with `isStale: true` and dynamically recomputed on demand.
- **Deep Cross-View Navigation**:
  - **Resume Analyzer**: Features a 1-click action card to "Find Matching Jobs" (pre-filtered for the active resume), "Build My Learning Plan" (navigating to Career Growth), and "Improve Resume in Builder".
  - **Recommended Jobs**: Eliminates misleading empty states when resumes exist; displays real vacancies ranked against the selected resume with a direct "Learn Missing Skills for This Role" button that seeds the Career Growth roadmap.
  - **Career Growth**: Features an "Open Added Bullet in Builder" action upon STAR bullet approval so candidates can immediately see their live portfolio additions reflected in the Resume Builder.

---

## 🛠️ Requirements & Setup

### Prerequisites
- Node.js 20+
- MongoDB 6.0+ (Local instance or MongoDB Atlas)
- OpenAI-compatible API Key (for AI suggestions & rewriting)

### Environment Configuration

#### Server (`server/.env`)
```ini
PORT=4000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/resumeiq
JWT_SECRET=your-64-character-random-secret-key
JWT_EXPIRES_IN=1d
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
AI_API_KEY=your-api-key-here
MAX_UPLOAD_MB=5

# Optional: Adzuna API credentials for live regional jobs with salary data
# Registration: https://developer.adzuna.com (Free tier: 250 calls/month, pay-as-you-go thereafter)
# Note: Remotive and Arbeitnow APIs work out-of-the-box without any API keys!
ADZUNA_APP_ID=
ADZUNA_APP_KEY=
ADZUNA_COUNTRY=us
```

#### Client (`client/.env`)
```ini
VITE_API_URL=http://localhost:4000/api
```

---

## 🚀 Running the Application

### 1. Start Server
```bash
cd server
npm install
npm run dev
```
The server will run on `http://localhost:4000`.

### 2. Start Client
```bash
cd client
npm install
npm run dev
```
The client will run on `http://localhost:5173`.

---

## 🧪 Testing & Verification

The test suite covers authentication, authorization, ownership, safe file uploads, scoring, AI integration, document exports, job recommendations, and shared resume intelligence.

To execute the test suite:
```bash
cd server
npm test
```

### Actual Test Results (Verified)
```text
 ✓ src/tests/scoring.test.ts (2 tests)
 ✓ src/tests/ai.test.ts (6 tests)
 ✓ src/tests/docxExport.test.ts (2 tests)
 ✓ src/tests/career.test.ts (10 tests)
 ✓ src/tests/ownership.test.ts (8 tests)
 ✓ src/tests/auth.test.ts (11 tests)
 ✓ src/tests/jobs.test.ts (7 tests)
 ✓ src/tests/sharedResume.test.ts (9 tests)
 ✓ src/tests/upload.test.ts (8 tests)

 Test Files  9 passed (9)
      Tests  63 passed (63)
```

### Test Coverage Details
1. **Authentication & Privacy (`auth.test.ts`)**:
   - Rejection of invalid email format and short passwords (< 10 characters).
   - Registration with password hashing, issuance of HttpOnly JWT and CSRF cookies.
   - Successful authentication and rejection of incorrect passwords (401 Unauthorized).
   - GDPR data export endpoint verification.
   - Cascading account and resume permanent deletion.
2. **Authorization & Ownership (`ownership.test.ts`)**:
   - Cross-user data isolation (User B cannot read, update, or delete User A's resumes).
   - CSRF token validation on all mutating routes (POST, PUT, DELETE).
   - Safe 404 responses on non-existent or invalid ObjectIds.
3. **Safe File Uploads (`upload.test.ts`)**:
   - Rejection of unauthenticated requests and requests without CSRF tokens.
   - Binary signature (magic bytes) verification for genuine PDF (`%PDF`) and DOCX (`PK\x03\x04`) files.
   - Automatic OCR processing for scanned/image-based PDFs.
   - Automatic creation of persistent `Resume` document with `source: 'upload'`.
4. **Scoring & Analysis (`scoring.test.ts`)**:
   - Deterministic rubric scoring across all 6 categories.
   - Action verbs and metrics extraction.
   - Job description keyword overlap percentage computation.
5. **AI Integration & Error Handling (`ai.test.ts`)**:
   - Zod schema validation of AI responses.
   - Explicit handling for missing API keys (503), quota limits (429), API failures (502), and malformed JSON.
6. **Document Export (`docxExport.test.ts`)**:
   - Generates valid DOCX buffers across all 5 resume templates (`ats`, `modern`, `minimal`, `executive`, `tech`).
7. **Job Recommendations & Search (`jobs.test.ts`)**:
   - Real job search aggregation with query, location, and work-mode filtering.
   - Authenticated personalized job recommendation scoring against user's active resume.
   - Missing skills, matched skills, and actionable improvement tips calculation.
   - Saving and removing bookmarked jobs with user isolation.
   - Getting, updating, and resetting user location preferences.
8. **Skill Gap Analysis & Learning Roadmaps (`career.test.ts`)**:
   - Generates 4-way skill classification (`demonstrated`, `missing` labeled as "Not demonstrated in resume", `strengthen`, `optional`) and tailored weekly milestones.
   - Enforces user isolation and CSRF validation on all career endpoints.
   - Updates milestone topic progress (`not_started`, `in_progress`, `completed`) and recalculates completion %.
   - Updates user-confirmed skill proficiency (`confirmed_known`, `learning`, `want_to_learn`).
   - Updates portfolio project progress with demo/repository URLs.
   - Honest resume bullet approval: modifies user's active resume and dynamically recalculates ATS score.
   - Roadmap deletion and user ownership boundaries.
9. **Shared Resume Intelligence & Multi-Page Sync (`sharedResume.test.ts`)**:
   - Active resume switching (`PUT /api/analyze/active-resume`) and persistence to User record.
   - Recommended Jobs automatic resolution of user's active resume without empty state prompts.
   - Resume Analysis persistence (`ResumeAnalysis` collection) with content hash verification.
   - Invalidation of cached analysis when resumes are modified in builder (`PUT /api/resumes/:id`).
   - Force re-analysis endpoint (`POST /api/analyze/resume/:id`).
   - Dedicated resume analysis query (`GET /api/analyze/resume/:id`).
   - Career gap analysis automatic resolution of selected resume ID.
   - Cascading cleanup of `ResumeAnalysis` upon resume deletion (`DELETE /api/resumes/:id`).
   - User isolation on analysis retrieval and mutation.

---

## 📡 API Overview

| Method | Endpoint | Description | Auth Required | CSRF Required |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Service health status | No | No |
| `GET` | `/api/auth/csrf-token` | Fetch CSRF token | No | No |
| `POST` | `/api/auth/register` | Register new user account | No | No |
| `POST` | `/api/auth/login` | Sign in with email and password | No | No |
| `POST` | `/api/auth/logout` | Sign out and clear cookies | No | No |
| `GET` | `/api/auth/me` | Current authenticated user profile & active resume ID | Yes | No |
| `GET` | `/api/auth/export-data`| Export all account & resume data (JSON) | Yes | No |
| `DELETE`| `/api/auth/account` | Delete account and all resumes | Yes | Yes |
| `GET` | `/api/resumes` | List user resumes & active resume ID | Yes | No |
| `POST` | `/api/resumes` | Create new resume in builder | Yes | Yes |
| `GET` | `/api/resumes/:id` | Get specific resume | Yes | No |
| `PUT` | `/api/resumes/:id` | Update resume & invalidate stale analysis cache | Yes | Yes |
| `DELETE`| `/api/resumes/:id` | Delete resume, reassign active ID & cascade delete analysis | Yes | Yes |
| `GET` | `/api/resumes/:id/export/docx`| Download resume as DOCX | Yes | No |
| `POST` | `/api/analyze/upload` | Upload & parse PDF/DOCX/image, create Resume & persist analysis | Yes | Yes |
| `POST` | `/api/analyze/text` | Score raw resume text against optional job description | Yes | Yes |
| `GET` | `/api/analyze/resume/:id` | Get fresh or cached analysis for a specific resume | Yes | No |
| `POST` | `/api/analyze/resume/:id` | Force re-analysis or compare against target role/job desc | Yes | Yes |
| `PUT` | `/api/analyze/active-resume` | Set active resume ID on user profile | Yes | Yes |
| `POST` | `/api/analyze/ai-suggestions` | AI suggestions with anti-hallucination check | Yes | Yes |
| `POST` | `/api/analyze/ai-rewrite` | AI STAR bullet point rewriting | Yes | Yes |
| `GET` | `/api/jobs/search` | Search verified jobs with location/mode filters | No | No |
| `GET` | `/api/jobs/recommended` | Personalized resume-matched job rankings for active resume | Yes | No |
| `GET` | `/api/jobs/preferences` | Retrieve user location & work-mode settings | Yes | No |
| `PUT` | `/api/jobs/preferences` | Update user location & work-mode settings | Yes | Yes |
| `DELETE`| `/api/jobs/preferences` | Reset user location preferences to defaults | Yes | Yes |
| `GET` | `/api/jobs/saved` | List bookmarked jobs for authenticated user | Yes | No |
| `POST` | `/api/jobs/saved` | Bookmark/save a job listing | Yes | Yes |
| `DELETE`| `/api/jobs/saved/:jobId` | Remove a bookmarked job | Yes | Yes |
| `GET` | `/api/career/roadmap` | Fetch active learning roadmap for selected resume | Yes | No |
| `POST` | `/api/career/analyze-gaps` | Generate personalized skill gaps & weekly roadmap for resume | Yes | Yes |
| `PUT` | `/api/career/topic-progress` | Update milestone topic progress & recompute completion % | Yes | Yes |
| `PUT` | `/api/career/skill-status` | Confirm skill proficiency or mark as learning | Yes | Yes |
| `PUT` | `/api/career/project-progress`| Update portfolio project progress & repository/demo links | Yes | Yes |
| `POST` | `/api/career/approve-bullet`| Review, edit, approve & append bullet to resume + re-score ATS | Yes | Yes |
| `DELETE`| `/api/career/roadmap` | Delete / reset current learning roadmap | Yes | Yes |


