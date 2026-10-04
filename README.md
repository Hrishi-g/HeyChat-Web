# 💬 HeyChat UI — Frontend Web Client

A modern, sleek, real-time messaging web application built with **React**, **Vite**, **React Router**, **Axios**, and **WebSockets**.

---

## ✨ Features

- ⚡ **Real-Time Messaging**: Bidirectional, low-latency messaging via WebSocket connection.
- 🔐 **Secure Auth Flow**: Mobile + Password login with OTP Email verification. Supports `HttpOnly` JWT cookie authentication.
- 💬 **Conversations & Contacts**: Instant search by mobile number to start new conversations.
- 🟢 **Live Online/Offline Indicators**: Real-time user status and active connection tracking.
- 👤 **User Profile Management**: View and edit profile details, profile images, and personal preferences.
- 🎨 **Modern Responsive UI**: Styled with glassmorphism, floating action buttons, and animated mesh background gradients.
- ⏳ **Graceful Loading & Error UI**: Built-in suspense boundaries, spinners, and authentication session recovery.

---

## 🛠️ Tech Stack

- **Framework**: [React 18](https://react.dev/) + [Vite](https://vitejs.dev/)
- **Routing**: [React Router v6](https://reactrouter.com/)
- **HTTP Client**: [Axios](https://axios-http.com/)
- **WebSockets**: Native WebSockets with auto-reconnect logic
- **Icons**: Lucide React / Inline SVG
- **Styling**: Modern CSS3 (CSS Variables, Flexbox/Grid, Keyframe Animations)

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: `v18.x` or higher
- **npm** or **yarn**

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/chatApp_Fe.git
   cd chatApp_Fe
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the root directory:
   ```env
   VITE_BE_HTTP_URL=http://localhost:8080
   VITE_BE_WS_URL=ws://localhost:8080
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open your browser at `http://localhost:5173`.

---

## 📦 Project Structure

```text
chatApp_Fe/
├── public/                # Static assets (favicons, icons)
├── src/
│   ├── api/
│   │   └── api.js         # Axios instance with credentials & interceptors
│   ├── assets/            # Global brand images & vector assets
│   ├── components/
│   │   ├── chat/          # Chat container & message list UI
│   │   ├── home/          # Main dashboard & loading layout
│   │   ├── login/         # Authentication & OTP login card
│   │   ├── profile/       # Profile management & DatePicker
│   │   ├── sidebar/       # Primary navigation bar
│   │   └── signup/        # User registration form
│   ├── App.jsx            # Main app router & suspense setup
│   ├── main.jsx           # React DOM entry point
│   └── index.css          # Global CSS reset & theme styling
├── index.html             # HTML entry point
├── vite.config.js         # Vite configuration
└── package.json           # Dependencies and scripts
```

---

## 🌐 Production Deployment

To build the project for production:

```bash
npm run build
```

This generates an optimized static build in the `dist/` directory.

### Production Environment Variables

When deploying to **Vercel**, **Netlify**, or **Cloudflare Pages**:

| Environment Variable | Production Value Example | Description |
| :--- | :--- | :--- |
| `VITE_BE_HTTP_URL` | `https://api.yourdomain.com` | Backend HTTPS API URL |
| `VITE_BE_WS_URL` | `wss://api.yourdomain.com` | Backend WSS WebSocket URL |

---

## 📄 License

This project is licensed under the MIT License.
