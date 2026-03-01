# QuickHire Backend API 🚀

A robust Backend API for the QuickHire job platform, built with **Node.js**, **Express**, and **MongoDB**. It provides a complete recruitment workflow including user authentication, job management, and application tracking.

## 🌟 Features

-   **Authentication & Authorization**: Secure user registration and login using JWT (JSON Web Tokens) and bcrypt for password hashing.
-   **Job Management**:
    -   Create and delete jobs (Admin only).
    -   Fetch job details and lists.
    -   Advanced filtering (search by title/company, location, and category).
-   **Job Collections**: Authenticated users can bookmark/collect jobs they are interested in.
-   **Applications**:
    -   Job seekers can apply for jobs with resume links and cover notes.
    -   Supports both authenticated and anonymous applications.
    -   Admin dashboard to view all applications.
-   **Security**: CORS enabled, input validation via `express-validator`, and protected routes.

---

## 🛠️ Tech Stack

-   **Runtime**: Node.js
-   **Framework**: Express.js
-   **Database**: MongoDB with Mongoose ODM
-   **Security**: JWT, bcryptjs
-   **Validation**: express-validator
-   **Config**: dotenv

---

## 🚀 Getting Started

### Prerequisites

-   Node.js (v14 or higher)
-   MongoDB account (Local or Atlas)
-   npm or yarn

### Installation

1.  **Clone the repository**:
    ```bash
    git clone [your-repository-url]
    cd quick_hireBackend
    ```

2.  **Install dependencies**:
    ```bash
    npm install
    ```

3.  **Setup Environment Variables**:
    Create a `.env` file in the root directory and add the following:
    ```env
    PORT=5000
    MONGODB_URI=your_mongodb_connection_string
    JWT_SECRET=your_jwt_secret_key
    ```

4.  **Run the application**:
    ```bash
    # Start the server
    npm start
    ```
    The server will start on `http://localhost:5000` (or your defined PORT).

---

## 🔌 API Endpoints

### Auth
-   `POST /api/auth/register` - Create a new user account.
-   `POST /api/auth/login` - Login to existing account and receive a token.

### Jobs
-   `GET /api/jobs` - List all jobs (Supports query params: `search`, `location`, `category`).
-   `GET /api/jobs/:id` - Get details of a single job.
-   `GET /api/jobs/collections` - Get all jobs collected by the logged-in user (Auth required).
-   `POST /api/jobs` - Create a new job post (Admin required).
-   `DELETE /api/jobs/:id` - Delete a job post (Admin required).
-   `POST /api/jobs/:id/collect` - Toggle job bookmark/collection status (Auth required).

### Applications
-   `POST /api/applications` - Submit a new application.
-   `GET /api/applications/me` - View applications submitted by the current user (Auth required).
-   `GET /api/applications` - View all applications across the platform (Admin required).

---

## 📁 Project Structure

```text
├── server/
│   ├── config/       # Database configuration
│   ├── middleware/   # Auth and access control middlewares
│   ├── models/       # Mongoose Schemas (User, Job, Application)
│   ├── routes/       # Express Route Handlers
│   └── index.js      # Application Entry Point
├── .env              # Sensitive Config
└── package.json      # Dependencies and Scripts
```

## 📜 License

This project is licensed under the ISC License.
