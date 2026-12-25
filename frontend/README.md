# QueueFree Local Shopping — Frontend

## Run locally
1. Extract this frontend folder.
2. Open the folder in VS Code / terminal.
3. Run `npm install`.
4. Run `npm run dev`.

## Frontend behavior in this build
- Registration creates an account but does **not** automatically log the user in. Login is required after registration.
- Customer and shopkeeper routes are role-protected in the frontend.
- Customer carts are stored separately per customer account.
- Each checkout creates a separate reservation for every shop represented in the cart. A later checkout appends new reservations; it does not replace earlier reservations.
- Each reservation has its own unique QR payload and five-hour expiry.
- Shopkeeper verification checks the reservation ID, shop ID, matching expiry, pending status, and expiry time. A successful scan updates only that reservation.
- Reservations remain in customer history after collection or expiry.
- Product and shop demo data remain in browser localStorage.

## Important integration boundary
This ZIP contains **frontend files only**. The supplied backend was inspected for API compatibility but was not changed or included. This frontend build still uses localStorage demo authentication, inventory, and reservations. It is suitable for frontend workflow testing, not production authentication or multi-device synchronization.

### Small backend work needed later (not done here)
1. Add reservation endpoints/model: create one reservation per shop, list customer reservations, list shop reservations, and verify/collect a reservation with server-side five-hour expiry and duplicate-scan protection.
2. Add shopkeeper shop-details read/update endpoints (`GET my shop`, `PUT update my shop`).
3. Extend product update validation to support stock fields (`totalStock`, `availableStock`) and use the existing update route for activate/deactivate.
4. During real registration integration, create the shop after shopkeeper authentication using the existing `/api/shops/register` route. The current backend registration endpoint does not create a shop itself.

The backend currently enforces one shop per shopkeeper. No change to that rule is required for the frontend flow where each shopkeeper owns one shop.
