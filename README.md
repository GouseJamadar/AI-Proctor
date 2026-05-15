# SentinelAI – A Multi-Layered AI Proctoring Ecosystem

SentinelAI is a production-ready, state-of-the-art proctoring system designed to ensure examination integrity through multi-layered AI monitoring and secure authentication.

## 🚀 Key Features

- **2-Strike Rule**: A sophisticated violation enforcement system that warns students on the first breach and automatically disqualifies them on the second, capturing photographic evidence for audits.
- **AI Vision Engine**: Real-time monitoring using TensorFlow.js (COCO-SSD) to detect unauthorized devices (phones, books, laptops), multiple people in frame, and candidate presence.
- **Bento UI**: A premium, modern dashboard interface built with React and Tailwind CSS, featuring glassmorphism, dynamic animations (Framer Motion), and real-time status indicators.
- **OTP Auth & Security**: Secure candidate registration and login with email verification (OTP) powered by EmailJS, and persistent forensic logging to MongoDB Atlas.
- **Eye Gaze Tracking**: Advanced monitoring of eye movement to detect off-screen glancing (placeholder implementation).
- **Browser Lock**: Tab switching and window blur detection to prevent external research during exams.

## 🛠 Tech Stack

- **Frontend**: React.js, Vite, Tailwind CSS, TensorFlow.js, Lucide Icons, Framer Motion.
- **Backend**: Node.js, Express.js, Mongoose (MongoDB Atlas).
- **Services**: EmailJS (OTP Verification).
- **Monitoring**: COCO-SSD (AI Object Detection).

## 📦 Setup and Installation

### Prerequisites
- Node.js (v18+)
- MongoDB Atlas account (for backend)
- EmailJS account (for OTP service)

### 1. Root Workspace Setup
Clone the repository and install root dependencies:
```bash
git clone https://github.com/[your-username]/SentinelAI.git
cd SentinelAI
npm install
```

### 2. Backend Configuration
Navigate to the `backend` folder:
```bash
cd backend
npm install
```
Create a `.env` file in the `backend` directory:
```env
PORT=8000
MONGODB_URI=your_mongodb_connection_string
```

### 3. Frontend Configuration
Navigate to the `frontend` folder:
```bash
cd ../frontend
npm install
```
Create a `.env` file in the `frontend` directory:
```env
VITE_EMAILJS_SERVICE_ID=your_service_id
VITE_EMAILJS_TEMPLATE_ID=your_template_id
VITE_EMAILJS_PUBLIC_KEY=your_public_key
```

### 4. Running the Application
Return to the root directory and run both servers simultaneously:
```bash
cd ..
npm run dev
```

The application will be available at `http://localhost:5173` (Frontend) and `http://localhost:8000` (Backend).

## 📄 License
This project is licensed under the MIT License.
