my-react-app/
├── public/                 # Static assets (favicon, manifest, index.html)
└── src/
    ├── assets/             # Global static files
    │   ├── images/
    │   └── icons/
    │
    ├── components/         # Shared, "Dumb" UI Components (The Building Blocks)
    │   ├── Button/
    │   │   ├── Button.jsx
    │   │   ├── Button.module.css
    │   │   └── index.js
    │   └── Input/
    │       ├── Input.jsx
    │       ├── Input.module.css
    │       └── index.js
    │
    ├── config/             # Environment variables and global constants
    │   └── constants.js
    │
    ├── context/            # Global State Management (React Context)
    │   └── AuthContext.jsx
    │
    ├── features/           # BUSINESS LOGIC (Organized by domain)
    │   ├── auth/           # Everything related to Login/Signup
    │   │   ├── components/ # Sub-components used only in Auth
    │   │   ├── hooks/      # useAuth, useLogin
    │   │   ├── services/   # authApi.js
    │   │   └── index.js    # Public API for this feature
    │   └── dashboard/
    │       ├── components/
    │       └── Dashboard.jsx
    │
    ├── hooks/              # Global reusable hooks
    │   ├── useLocalStorage.js
    │   └── useWindowSize.js
    │
    ├── layouts/            # Page wrappers (e.g., MainLayout, AdminLayout)
    │   └── MainLayout.jsx
    │
    ├── pages/              # Route Components (The "Screens")
    │   ├── Home.jsx
    │   ├── Login.jsx
    │   └── Profile.jsx
    │
    ├── services/           # Global API / Axios instances
    │   └── apiClient.js
    │
    ├── styles/             # Global CSS
    │   ├── variables.css   # Colors, spacing, etc.
    │   └── global.css
    │
    ├── utils/              # Pure Helper Functions
    │   └── formatDate.js
    │
    ├── App.jsx             # Main App entry point & Routing
    ├── main.jsx            # React DOM rendering
    └── App.css             # Root level styles