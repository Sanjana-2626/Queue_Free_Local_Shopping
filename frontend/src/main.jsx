
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import {CartProvider} from "./context/CartContext";
import {AppDataProvider} from "./context/AppDataContext";
import "./index.css";
ReactDOM.createRoot(document.getElementById("root")).render(
 <React.StrictMode><AppDataProvider><CartProvider><App/></CartProvider></AppDataProvider></React.StrictMode>
);
