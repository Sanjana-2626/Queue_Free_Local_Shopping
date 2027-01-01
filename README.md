# Queue-Free Local Shopping

A smart platform that connects customers with nearby local shops, allowing them to discover products, check availability, and reserve items before visiting the store.

## About the Project

Queue-Free Local Shopping aims to make shopping at local stores easier, faster, and more convenient.

Customers often visit multiple shops to find a product, only to discover that it is unavailable. This platform helps solve that problem by allowing customers to search for products across registered local shops, view product details and availability, and reserve items in advance.

Shopkeepers can manage their products, monitor inventory, and handle customer reservations through a dedicated dashboard.

**The platform supports in-store shopping, not home delivery.** Customers visit the shop, make their payment offline, and collect their reserved products.

## Key Features

### Customer Features
- User registration and login.
- Search for products across registered local shops.
- View product prices, availability, and shop details.
- Reserve available products before visiting the shop.
- Receive a reservation confirmation with a QR code.
- View reservation history and current reservation status.
- Cancel reservations when eligible.

### Shopkeeper Features
- Shopkeeper registration and authentication.
- Register and manage shop information.
- Add, update, and deactivate products.
- Manage product inventory.
- Record offline sales and update stock automatically.
- View customer reservations.
- Verify customer reservations using QR codes.
- Confirm product collection.

### Reservation Management
- Automatic reservation expiry.
- Stock is reserved when a reservation is created.
- Stock is released when a reservation is cancelled or expires.
- Stock is deducted when a reservation is successfully collected.
- Reservation validity is limited to a maximum of five hours and cannot extend beyond the shop's closing time.

## How It Works

### Customer Workflow

1. The customer registers or logs into the platform.
2. Searches for a required product.
3. Views matching products, prices, availability, and nearby shop information.
4. Selects a shop and reserves the required quantity.
5. Receives a reservation confirmation and QR code.
6. Visits the selected shop before the reservation expires.
7. Shows the QR code to the shopkeeper.
8. After verification, the shopkeeper confirms collection.
9. The customer collects the product and completes payment at the physical store.

### Shopkeeper Workflow

1. The shopkeeper registers and logs in.
2. Registers their shop.
3. Adds products and maintains inventory details.
4. Receives customer reservations.
5. Scans or submits the customer's QR code for verification.
6. Confirms collection after the customer arrives.
7. The system automatically updates the inventory.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, JavaScript, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcryptjs |
| QR Code | qrcode |
| Scheduled Tasks | node-cron |
| API Testing | Postman |

## Project Structure

```text
Queue-Free-Local-Shopping/
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── .gitignore
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── models/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── utils/
│   │   ├── jobs/
│   │   └── server.js
│   │
│   ├── package.json
│   └── .gitignore
│
└── README.md
```

## Getting Started

Follow these steps to run the project locally.

### Prerequisites

Make sure you have installed:

- Node.js and npm
- MongoDB Atlas account or a MongoDB instance
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Sanjana-2626/Queue_Free_Local_Shopping.git
cd Queue-Free-Local-Shopping
```

### 2. Set Up the Backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Start the backend server:

```bash
npm run dev
```

If a development script is not configured, use:

```bash
node src/server.js
```

The backend will run at:

`http://localhost:5000`

### 3. Set Up the Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create a frontend `.env` file if required by the application.

For a Vite-based React application, the API URL can be configured as:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed in the terminal to access the application.

## API Overview

The backend provides REST APIs for the following modules:

| Module | Purpose |
|---|---|
| Authentication | Customer and shopkeeper registration and login |
| Shops | Shop registration and management |
| Products | Product management, search, and offline stock updates |
| Reservations | Reservation creation, cancellation, and history |
| QR Verification | Verify reservations and confirm collection |

All protected endpoints require JWT-based authentication and role-based authorization.

## Inventory Management Logic

The platform maintains three important stock values:

- **Total Stock:** Overall quantity currently owned by the shop.
- **Available Stock:** Quantity available for new reservations or offline purchases.
- **Reserved Stock:** Quantity currently held for active reservations.

The inventory follows this relationship:

`Total Stock = Available Stock + Reserved Stock`

Stock is automatically adjusted during reservation creation, cancellation, expiry, offline sales, and collection.

## Future Enhancements

- Advanced typo-tolerant product search.
- Improved product discovery and filtering.
- Location-based shop recommendations.
- Enhanced notifications for reservation updates.
- Additional analytics for shopkeepers.

## Project Objective

The main objective of Queue-Free Local Shopping is to strengthen the connection between customers and local retailers by making product discovery and reservation more convenient while helping shopkeepers manage inventory efficiently.

---

**Queue-Free Local Shopping — Discover locally. Reserve easily. Shop conveniently.**
