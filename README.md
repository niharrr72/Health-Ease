# Health Ease - Doctor Appointment Web App

- **Live Backend API**: [https://health-ease-nyuc.onrender.com](https://health-ease-nyuc.onrender.com)
- **Live Web App (Patient/Doctor)**: *[Vercel URL]*
- **Live Admin Dashboard**: *[Vercel URL]*

A full-stack web application that simplifies the process of booking doctor appointments. Built using the **MERN stack**.

## Tech Stack

- **Frontend**: React.js, Vite, Tailwind CSS
- **Backend**: Node.js, Express.js
- **Database**: MongoDB
- **Authentication**: JWT (JSON Web Token)
- **Image Upload**: Cloudinary

## Features

### Patient Portal
- User registration and login
- Browse doctors by specialty
- Book appointments with available time slots
- View and cancel appointments
- Manage medical history (add, edit, delete entries)
- Upload and store prescriptions

### Doctor Portal
- Doctor login and profile management
- Set weekly availability schedule
- View patient appointments
- Mark appointments as completed or cancelled
- Track earnings

### Admin Panel
- Admin dashboard with overview statistics
- Add and manage doctors
- View all appointments

## Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/health-ease.git
   cd health-ease
   ```

2. Install dependencies:
   ```bash
   # Backend
   cd backend && npm install
   
   # Frontend
   cd ../frontend && npm install
   
   # Admin
   cd ../admin && npm install
   ```

3. Create `.env` file in the `backend` folder:
   ```env
   MONGODB_URI=mongodb://localhost:27017
   JWT_SECRET=your_secret_key
   ADMIN_EMAIL=admin@healthease.com
   ADMIN_PASSWORD=your_password
   CLOUDINARY_NAME=your_cloudinary_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_SECRET_KEY=your_secret_key
   ```

4. Run the application:
   ```bash
   # Backend (port 4000)
   cd backend && npm run server
   
   # Frontend (port 5173)
   cd frontend && npm run dev
   
   # Admin Panel (port 5174)
   cd admin && npm run dev
   ```

## Project Structure

```
health-ease/
├── frontend/     # Patient-facing React app
├── admin/        # Admin panel React app
└── backend/      # Express.js API server
```
