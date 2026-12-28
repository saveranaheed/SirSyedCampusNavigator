# Web-Based 3D Campus Virtual Tour and Operational Support System

A web-based campus navigation and management system developed for **Sir Syed CASE Institute of Technology, Sector B-17, Islamabad**.

The system provides an interactive 3D campus map, faculty cabin search, campus directory, student support requests, and an admin dashboard for managing faculty and support requests.

## Features

### 1. Interactive 3D Campus Map
- View the campus through an interactive 3D map.
- Navigate between different floors.
- Search for campus locations and facilities.
- View building and location details.
- Display routes between campus locations.

### 2. Campus Directory
- Browse campus locations.
- Filter locations by category.
- View building and floor information.
- Search for classrooms, labs, offices, and other facilities.

### 3. Faculty Cabin Search
- Search faculty by name, department, cabin, or floor.
- View faculty designation and contact information.
- Check faculty office schedules.
- Locate faculty members on the campus map.

### 4. Student Support System
- Submit technical support requests.
- Report projector, internet, computer, and other issues.
- View submitted requests and their status.
- Track requests using a unique request ID.

### 5. Admin Dashboard
- Manage faculty records.
- Add, edit, and delete faculty.
- View student support requests.
- Update request status:
  - Pending
  - In Progress
  - Resolved
- Filter requests by status.
- View student information and complaint details.

### 6. Authentication and User Roles
- Student and admin login.
- Student account registration.
- Session-based authentication.
- Role-based dashboard access.
- Protected admin operations.
- Logout functionality.

## Technologies Used

**Frontend**
- HTML5
- CSS3
- JavaScript
- Three.js

**Backend**
- Node.js
- Express.js
- Express Session

**Database**
- MySQL
- XAMPP
- phpMyAdmin

**Other Tools**
- Visual Studio Code
- Git and GitHub
- bcrypt for password hashing

## Project Structure

```text
SirSyedCampusNavigator/
│
├── backend/
│   ├── config/
│   │   └── db.js
│   │
│   ├── routes/
│   │   ├── auth.js
│   │   ├── faculty.js
│   │   └── support.js
│   │
│   ├── server.js
│   ├── package.json
│   └── package-lock.json
│
├── data/
│   └── locations.json
│
├── index.html
├── login.html
├── signup.html
├── login.js
├── signup.js
├── logout.js
├── protect.js
├── script.js
├── map3d.js
├── style.css
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/SirSyedCampusNavigator.git
```

Navigate to the project folder:

```bash
cd SirSyedCampusNavigator
```

### 2. Start XAMPP

- Open XAMPP Control Panel.
- Start Apache.
- Start MySQL.
- Open phpMyAdmin at:

```text
http://localhost/phpmyadmin
```

### 3. Create the Database

Create a MySQL database named:

```text
campus_tour
```

Make sure the required tables are created:

- users
- campus_locations
- faculty
- support_requests
- faculty_availability

The tables must use the project’s expected column names and relationships.

### 4. Configure Environment Variables

Inside the `backend` folder, create a file named `.env`.

Add the following configuration:

```env
PORT=3000

SESSION_SECRET=your_long_random_secret

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=campus_tour
```

Update the database username and password according to your MySQL configuration.

**Important:** Never upload the `.env` file to GitHub.

### 5. Install Backend Dependencies

Open the terminal in VS Code:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

### 6. Run the Application

```bash
npm run dev
```

The application will run at:

```text
http://localhost:3000
```

Open the application in your browser using the URL above.

Use the Express server URL instead of VS Code Live Server so that API requests and login sessions work correctly.

## Admin Account Setup

1. Register an account through the signup page.
2. Open phpMyAdmin.
3. Select the `campus_tour` database.
4. Open the `users` table.
5. Edit the account you want to make an administrator.
6. Change its `role` value from `student` to `admin`.
7. Save the changes.

Newly registered accounts are assigned the student role by default.

## Main API Routes

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/signup` | Register a student |
| POST | `/api/auth/login` | User login |
| GET | `/api/auth/me` | Check login session |
| POST | `/api/auth/logout` | User logout |
| GET | `/api/faculty` | Get faculty records |
| POST | `/api/faculty` | Add faculty |
| PUT | `/api/faculty/:id` | Update faculty |
| DELETE | `/api/faculty/:id` | Delete faculty |
| POST | `/api/support` | Submit support request |
| GET | `/api/support/my` | View student's requests |
| GET | `/api/support` | Admin views all requests |
| PATCH | `/api/support/:id/status` | Update request status |
| DELETE | `/api/support/:id` | Delete support request |

## Project Purpose

The purpose of this project is to make campus navigation easier for students and visitors while providing a centralized platform for faculty information and technical support requests.

It combines interactive 3D visualization with database-driven campus operations to improve the campus experience.

## Developer

Developed as an academic web development project.

**Project:** Web-Based 3D Campus Virtual Tour and Operational Support System

**Institution:** Sir Syed CASE Institute of Technology, Islamabad\
