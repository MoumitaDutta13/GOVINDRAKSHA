# GOVINDRAKSHA
### Women Safety & Emergency Assistance Platform

**Technology that connects people, location, and timely support.**

*Every Draupadi deserves a Govind.*

---

## 📌 About the Project

**GOVINDRAKSHA** is a web-based Women Safety and Emergency Assistance Platform designed to improve personal safety through emergency alerts, real-time location sharing, trusted contacts, and coordinated volunteer assistance.

The platform connects women in distress with their trusted emergency contacts and nearby verified volunteers through a structured SOS-based emergency response system.

It aims to reduce delays in seeking help, simplify emergency communication, and provide a centralized platform for monitoring and coordinating safety-related incidents.

The system provides three role-based experiences: Women Users, Volunteers, and Administrators.

## 🎯 Objectives

- Provide an immediate SOS mechanism for emergency situations.
- Enable real-time location sharing during emergencies.
- Connect users with nearby verified volunteers.
- Facilitate communication with trusted emergency contacts.
- Provide a structured emergency incident tracking system.
- Enable administrators to monitor incidents and coordinate responses.
- Improve awareness through nearby safety-resource discovery.

## ✨ Key Features

### 1. Women User Features

- User registration and secure login.
- Personal profile management.
- Add, update, and manage trusted emergency contacts.
- Activate SOS emergency alerts.
- Share live location during emergencies.
- View ongoing emergency status.
- Cancel active emergency requests.
- Access emergency history.
- Discover nearby safety resources.
- Share emergency information with trusted contacts.

### 2. Volunteer Features

- Volunteer registration and login.
- Volunteer profile management.
- Administrator-based volunteer verification.
- Update availability status.
- Share current location.
- Discover nearby emergency incidents.
- Receive emergency assignment offers.
- Accept or decline assistance requests.
- Update response progress.
- Mark assistance as completed.
- Push notification subscription support.

### 3. Administrator Features

- Secure administrator access.
- Manage and review user accounts.
- Activate or deactivate user accounts.
- View registered volunteers and responders.
- Approve or reject volunteer applications.
- Monitor active and historical emergency incidents.
- Acknowledge emergency incidents.
- Update incident response status.
- Resolve emergency incidents.
- Monitor volunteer assignments.
- View platform performance analytics.
- Filter incident reports.
- Export incident reports in CSV format.

### 4. Emergency Location Sharing

- Start and manage location-sharing sessions.
- Periodically update user location.
- Share temporary location-access links with trusted contacts.
- Provide access to shared location through a unique link.
- Support time-limited location-sharing permissions.

### 5. Safety Resources

- Discover nearby safety resources.
- Access location-based resource information.
- Support geographic resource discovery.

### 6. Notifications and Emergency Communication

- Browser push notification support.
- Configurable SMS integration.
- Configurable WhatsApp messaging integration.
- Copyable emergency messages as a manual communication fallback.

*SMS and WhatsApp delivery depend on external provider configuration and successful delivery responses.*

---

## 👥 User Roles

| Role | Responsibilities |
|---|---|
| Women User | Manage profile, trusted contacts, SOS alerts, location sharing and emergency history. |
| Volunteer | Register, get verified, manage availability and respond to emergency assignments. |
| Administrator | Manage users, verify volunteers, monitor incidents and review reports. |

---

## 🛠️ Technology Stack

### Frontend

- React 19
- Vite
- Tailwind CSS 4
- React Router
- Axios
- Leaflet
- React-Leaflet
- Lucide React

### Backend

- Node.js
- Express.js 5
- REST API
- JWT Authentication
- bcryptjs
- Middleware-based authorization

### Database

- MongoDB
- Mongoose

### Integrations and Services

- Twilio – SMS and WhatsApp messaging
- Web Push – Browser push notifications
- Browser Geolocation API – Location access
- Leaflet – Interactive maps

### Development Tools

- Visual Studio Code
- Git and GitHub
- npm
- Postman (for API testing)

---

## 🏗️ Project Architecture

GOVINDRAKSHA follows a client-server architecture.

1. **Frontend:** Provides the user interface for women users, volunteers, and administrators.
2. **Backend:** Handles authentication, authorization, emergency operations, volunteer coordination, and business logic.
3. **Database:** MongoDB stores user accounts, emergency incidents, assignments, contacts, location sessions, and safety resources.
4. **External Services:** Integrations support messaging, push notifications, and location-related functionality.

### Application Workflow

```text
              GOVINDRAKSHA
                    |
                    |
             User Registration
                    |
              Secure Login
                    |
          Role-Based Dashboard
                    |
       +------------+------------+
       |            |            |
     WOMEN       VOLUNTEER      ADMIN
       |            |            |
      SOS       Availability   User Management
       |            |            |
  Location      Location      Volunteer
   Sharing       Sharing      Verification
       |            |            |
 Trusted        Receive       Incident
 Contacts      Assignments    Monitoring
       |            |            |
       +------------+------------+
                    |
           Emergency Coordination
                    |
            Incident Tracking
                    |
             Status Updates
                    |
            Resolution / Closure
```

---

## 📂 Project Folder Structure

```text
GOVINDRAKSHA/
│
├── backend/
│   │
│   ├── config/
│   │   └── db.js
│   │
│   ├── controllers/
│   │   ├── activeEmergencyController.js
│   │   ├── adminAccountController.js
│   │   ├── adminController.js
│   │   ├── assignmentController.js
│   │   ├── authController.js
│   │   ├── contactController.js
│   │   ├── emergencyController.js
│   │   ├── locationController.js
│   │   ├── locationShareController.js
│   │   ├── responderController.js
│   │   └── safetyResourceController.js
│   │
│   ├── middleware/
│   │   └── authMiddleware.js
│   │
│   ├── models/
│   │   ├── Contact.js
│   │   ├── EmergencyIncident.js
│   │   ├── IncidentAssignment.js
│   │   ├── LocationSession.js
│   │   ├── LocationShareGrant.js
│   │   ├── Responder.js
│   │   ├── SafetyResource.js
│   │   └── User.js
│   │
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── assignmentRoutes.js
│   │   ├── authRoutes.js
│   │   ├── contactRoutes.js
│   │   ├── emergencyRoutes.js
│   │   ├── locationRoutes.js
│   │   ├── locationShareRoutes.js
│   │   ├── responderRoutes.js
│   │   └── safetyResourceRoutes.js
│   │
│   ├── scripts/
│   │   └── createAdmin.js
│   │
│   ├── services/
│   │   ├── locationShareService.js
│   │   ├── notificationService.js
│   │   ├── pushNotificationService.js
│   │   └── volunteerMatchingService.js
│   │
│   ├── server.js
│   ├── package.json
│   └── package-lock.json
│
├── frontend/
│   │
│   ├── public/
│   │   ├── govindraksha-logo.png
│   │   ├── govindraksha-sw.js
│   │   └── icons.svg
│   │
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   └── BrandHeader.jsx
│   │   │
│   │   ├── pages/
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── Contacts.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── EmergencyHistory.jsx
│   │   │   ├── LocationSharing.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── SafetyResources.jsx
│   │   │   ├── SharedLocation.jsx
│   │   │   ├── VolunteerDashboard.jsx
│   │   │   └── VolunteerProfile.jsx
│   │   │
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   └── vercel.json
│
└── README.md
```

---

## ⚙️ Installation and Setup

Follow these instructions to run GOVINDRAKSHA locally.

### Prerequisites

Make sure you have installed:

- Node.js (20.19+ or 22.12+ recommended)
- npm
- MongoDB or MongoDB Atlas account
- Git
- Visual Studio Code

### Step 1: Clone the Repository

```bash
git clone https://github.com/MoumitaDutta13/GOVINDRAKSHA.git
```

Navigate into the project:

```bash
cd GOVINDRAKSHA
```

### Step 2: Backend Setup

Navigate to the backend folder:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file inside the backend folder and configure the environment variables described below.

### Step 3: Environment Variables

Create:

```text
backend/.env
```

Add your own configuration:

```env
PORT=5000

MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_secure_jwt_secret

FRONTEND_URL=https://localhost:5173

CORS_ORIGINS=https://localhost:5173,http://localhost:5173

# Twilio Configuration (Optional)
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_SMS_FROM=your_twilio_sms_number
TWILIO_WHATSAPP_FROM=your_twilio_whatsapp_sender
TWILIO_WHATSAPP_CONTENT_SID=your_whatsapp_content_sid
TWILIO_WHATSAPP_CONTENT_VARIABLES=your_message_variables

# Web Push Configuration (Optional)
VAPID_PUBLIC_KEY=your_vapid_public_key
VAPID_PRIVATE_KEY=your_vapid_private_key
VAPID_SUBJECT=mailto:your-email@example.com
```

**Important:**
- Replace all placeholder values with your own credentials.
- Never upload `.env` to GitHub.
- Keep your JWT, MongoDB, Twilio, and VAPID credentials private.
- Twilio and Web Push integrations require their respective configurations.

### Step 4: Start the Backend Server

From the backend directory:

```bash
npm run dev
```

The backend will run on:

```text
http://localhost:5000
```

Backend health check:

```text
http://localhost:5000/api/health
```

### Step 5: Frontend Setup

Open another terminal and navigate to:

```bash
cd GOVINDRAKSHA/frontend
```

Install dependencies:

```bash
npm install
```

**Local HTTPS certificate setup**

The current Vite configuration expects local development certificates at:

```text
frontend/cert/dev-key.pem
frontend/cert/dev-cert.pem
```

These certificates are excluded from Git.

One way to create them on your development machine is to install [mkcert](https://github.com/FiloSottile/mkcert), then run:

```bash
mkdir cert
mkcert -install
mkcert -key-file cert/dev-key.pem -cert-file cert/dev-cert.pem localhost 127.0.0.1 ::1
```

Run these commands from the frontend directory.

### Step 6: Start the Frontend

```bash
npm run dev
```

Open the local application at:

```text
https://localhost:5173
```

Accept the locally generated development certificate in your browser when prompted.

---

## 🔐 Administrator Account Setup

GOVINDRAKSHA includes a separate script for creating an administrator account.

First, ensure that:

- The backend `.env` file is configured.
- MongoDB is connected.
- The backend dependencies are installed.

From the backend directory, run:

```bash
node scripts/createAdmin.js
```

Follow the terminal prompts to enter:

- Administrator name
- Email address
- Phone number
- Password
- Password confirmation

The script creates an administrator account with the appropriate role.

The administrator password must contain at least 12 characters.

---

## 🔄 Emergency Incident Lifecycle

The platform follows a structured incident lifecycle:

| Status | Description |
|---|---|
| Active | An emergency incident has been created through SOS. |
| Acknowledged | The administrator has acknowledged the incident. |
| Responding | The response process is underway. |
| Resolved | The incident has been closed with an outcome. |
| Cancelled | The user has cancelled the emergency request. |

Volunteer assignment statuses are tracked separately from the overall incident status.

---

## 🔒 Security and Privacy

The project incorporates several security-related mechanisms:

- JWT-based authentication.
- Password hashing using bcryptjs.
- Protected API routes.
- Role-based access control.
- Temporary location-sharing permissions.
- Hashed access tokens for temporary sharing grants.
- Expiry-based access to shared location information.
- Environment-based configuration for sensitive credentials.
- CORS restrictions for frontend origins.

Location information and emergency contact details are sensitive. Any public deployment should use HTTPS, secure credentials, and carefully configured access permissions.

---

## 🚀 Future Enhancements

Potential future improvements include:

- Native Android and iOS applications.
- Quick-access mobile SOS functionality.
- Voice-activated emergency assistance.
- Integration with official police and ambulance services.
- Wearable device integration.
- AI-assisted safety insights.
- Multilingual support.
- Expansion of verified volunteer networks across additional regions.

---

## ⚠️ Project Scope and Limitations

- GOVINDRAKSHA is a web-based platform.
- It does not directly dispatch police or ambulance services.
- Volunteer assistance depends on volunteer availability and participation.
- SMS and WhatsApp delivery depend on external gateway configuration and successful delivery.
- Location sharing requires device permission, internet connectivity, and an appropriate secure browser context.
- Localhost sharing links are intended for development and testing; real-world sharing requires a publicly accessible HTTPS deployment.

**GOVINDRAKSHA is intended to support emergency coordination and information sharing. It does not guarantee emergency response and should not replace official emergency services.**

---

## 💡 Project Significance

GOVINDRAKSHA aims to use technology to make emergency assistance more organized, accessible, and coordinated.

By combining SOS alerts, location sharing, trusted contacts, volunteer coordination, and administrator monitoring, the platform provides a centralized approach to women’s safety and emergency support.

Its central vision is to connect people, location, and timely support when it matters most.

---

## 👩‍💻 Developer

**Project:** GOVINDRAKSHA  
**Category:** Women Safety & Emergency Assistance Platform  
**Type:** Full-Stack Web Application  
**Repository:** [GOVINDRAKSHA on GitHub](https://github.com/MoumitaDutta13/GOVINDRAKSHA)

---

### ❤️ GOVINDRAKSHA

**Every Draupadi deserves a Govind.**

*Technology for safety, support, and empowerment.*
