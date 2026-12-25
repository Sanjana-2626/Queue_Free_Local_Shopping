
import {BrowserRouter,Routes,Route,Navigate} from "react-router-dom";
import AuthLayout from "./layouts/AuthLayout";
import CustomerLayout from "./layouts/CustomerLayout";
import ShopkeeperLayout from "./layouts/ShopkeeperLayout";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import CustomerDashboard from "./pages/customer/CustomerDashboard";
import Cart from "./pages/customer/Cart";
import Checkout from "./pages/customer/Checkout";
import Orders from "./pages/customer/Orders";
import ShopkeeperDashboard from "./pages/shopkeeper/ShopkeeperDashboard";
function App(){return <BrowserRouter><Routes>
<Route path="/" element={<Navigate to="/login" replace/>}/>
<Route element={<AuthLayout/>}><Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/></Route>
<Route element={<CustomerLayout/>}>
<Route path="/customer" element={<Navigate to="/customer/dashboard" replace/>}/>
<Route path="/customer/dashboard" element={<CustomerDashboard/>}/>
<Route path="/customer/cart" element={<Cart/>}/>
<Route path="/customer/checkout" element={<Checkout/>}/>
<Route path="/customer/orders" element={<Orders/>}/>
</Route>
<Route element={<ShopkeeperLayout/>}><Route path="/shopkeeper" element={<ShopkeeperDashboard/>}/><Route path="/shopkeeper/dashboard" element={<ShopkeeperDashboard/>}/></Route>
<Route path="*" element={<Navigate to="/login" replace/>}/>
</Routes></BrowserRouter>}
export default App;
