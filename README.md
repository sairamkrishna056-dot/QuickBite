
QUICKBITE - ONLINE FOOD ORDERING AND DELIVERY APPLICATION
==========================================================

1. PROJECT OVERVIEW
-------------------
QuickBite is a full-stack online food ordering and delivery
application inspired by platforms like Swiggy.

It allows customers to browse restaurants, explore food items,
place orders, and track their orders. Restaurant owners can
manage their restaurants and food items, while delivery agents
can manage assigned deliveries.

2. TECHNOLOGIES USED
--------------------
Frontend:
- React.js
- HTML
- CSS
- JavaScript

Backend:
- Node.js
- Express.js

Database:
- MongoDB
- MongoDB Atlas

Development and Testing Tools:
- Visual Studio Code
- Postman
- Git and GitHub
- Vercel (Frontend deployment)

3. PROJECT STRUCTURE
--------------------
QuickBite/
|
|-- frontend/
|   |-- public/
|   |-- src/
|   |-- index.html
|   |-- package.json
|   |-- vite.config.js
|
|-- backend/
|   |-- routes/
|   |-- controllers/
|   |-- models/
|   |-- config/
|   |-- server.js
|   |-- package.json
|
|-- backend_backup/
|
|-- README.txt

Note: The backend structure may contain additional files
and folders.

4. APPLICATION MODULES
----------------------

CUSTOMER MODULE:
- User registration and login
- Browse restaurants
- View available food items
- Add food items to cart
- Place food orders
- Provide delivery address
- GPS-based delivery location
- Cash on Delivery
- View order status
- Submit feedback

RESTAURANT OWNER MODULE:
- Restaurant owner login
- Manage restaurant details
- Add and manage food items
- View incoming orders
- Manage order status

DELIVERY AGENT MODULE:
- Delivery agent login
- View available orders
- Accept delivery requests
- View assigned orders
- Update delivery status

ADMIN MODULE:
- Administrative dashboard
- Manage application data
- Monitor users, restaurants and orders

5. INSTALLATION AND SETUP
-------------------------

Prerequisites:
- Node.js
- npm
- MongoDB Atlas account
- Git

STEP 1: Clone the repository

git clone https://github.com/sairamkrishna056-dot/QuickBite.git

STEP 2: Navigate to the project

cd QuickBite

STEP 3: Install frontend dependencies

cd frontend
npm install

STEP 4: Start the frontend

npm run dev

STEP 5: Open another terminal and navigate to backend

cd QuickBite/backend

STEP 6: Install backend dependencies

npm install

STEP 7: Configure environment variables

Create a .env file inside the backend folder.

Add the required configuration:

MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
PORT=5000

Use the exact environment variable names required by
your backend code. Do not upload your .env file to GitHub.

STEP 8: Start the backend

npm start

For development, if configured:

npm run dev

6. API TESTING
--------------

API testing can be performed using Postman.

Base URL (Local):

http://localhost:5000/api

Main API route groups:

Authentication:
- /api/auth

Restaurants:
- /api/restaurants

Food Items:
- /api/foods

Orders:
- /api/orders

Authentication uses JWT tokens where required.
Include the token in the Authorization header
using Bearer Token authentication.

7. FRONTEND DEPLOYMENT
----------------------

The React frontend can be deployed using Vercel.

Recommended Vercel configuration:

Framework Preset: Vite
Root Directory: frontend
Build Command: npm run build
Output Directory: dist

The backend must be deployed separately on a Node.js
hosting platform.

Configure the deployed backend API URL in the frontend
environment variables.

8. SECURITY
-----------

- Passwords should be stored using secure hashing.
- JWT authentication is used for protected routes.
- Keep database credentials in environment variables.
- Never upload secret keys or passwords to GitHub.
- Configure CORS for the deployed frontend domain.

9. PROJECT OBJECTIVE
--------------------

The main objective of QuickBite is to provide a convenient
online food ordering platform that connects customers,
restaurant owners, and delivery agents through a single
application.

10. DEVELOPER
-------------

Project Name: QuickBite
Project Type: Full Stack Web Application
Frontend: React.js
Backend: Node.js and Express.js
Database: MongoDB

GitHub Repository:
https://github.com/sairamkrishna056-dot/QuickBite

==========================================================
END OF README
==========================================================
