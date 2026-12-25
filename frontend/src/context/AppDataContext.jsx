import { createContext, useContext, useEffect, useMemo, useState } from "react";

const DataContext = createContext(null);

const read = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
};

const makeId = (prefix) =>
  `${prefix}_${globalThis.crypto?.randomUUID?.() || `${Date.now()}_${Math.random().toString(36).slice(2)}`}`;

export function AppDataProvider({ children }) {
  const [users, setUsers] = useState(() => read("qf_users_v2", []));
  const [shops, setShops] = useState(() => read("qf_shops_v2", []));
  const [products, setProducts] = useState(() => read("qf_products_v2", []));
  const [orders, setOrders] = useState(() => read("qf_orders_v2", []));

  const [profile, setProfile] = useState(() => {
    try {
      const tabProfile = sessionStorage.getItem("qf_profile_v2_tab");
      if (tabProfile) return JSON.parse(tabProfile);
      return read("qf_profile_v2", null);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    localStorage.setItem("qf_users_v2", JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem("qf_shops_v2", JSON.stringify(shops));
  }, [shops]);

  useEffect(() => {
    localStorage.setItem("qf_products_v2", JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem("qf_orders_v2", JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    if (profile) {
      sessionStorage.setItem("qf_profile_v2_tab", JSON.stringify(profile));
    } else {
      sessionStorage.removeItem("qf_profile_v2_tab");
    }
  }, [profile]);

  useEffect(() => {
    const syncFromOtherTab = (event) => {
      try {
        if (event.key === "qf_users_v2" && event.newValue) {
          setUsers(JSON.parse(event.newValue));
        }

        if (event.key === "qf_shops_v2" && event.newValue) {
          setShops(JSON.parse(event.newValue));
        }

        if (event.key === "qf_products_v2" && event.newValue) {
          setProducts(JSON.parse(event.newValue));
        }

        if (event.key === "qf_orders_v2" && event.newValue) {
          setOrders(JSON.parse(event.newValue));
        }
      } catch (error) {
        console.error("Unable to sync data between tabs:", error);
      }
    };

    window.addEventListener("storage", syncFromOtherTab);

    return () => {
      window.removeEventListener("storage", syncFromOtherTab);
    };
  }, []);

  const registerAccount = (details) => {
    const email = String(details.email || "").trim().toLowerCase();

    if (users.some((u) => u.email === email)) {
      return {
        ok: false,
        message: "An account with this email already exists. Please log in.",
      };
    }

    const user = {
      id: makeId("user"),
      name: details.name.trim(),
      email,
      phone: details.phone,
      password: details.password,
      role: details.role,
      shopId: null,
    };

    if (details.role === "SHOPKEEPER") {
      const shopId = makeId("shop");

      user.shopId = shopId;

      setShops((prev) => [
        ...prev,
        {
          id: shopId,
          ownerId: user.id,
          shopName: details.shopName.trim(),
          address: details.address.trim(),
          phone: details.phone,
          category: details.category,
          openingTime: details.openingTime,
          closingTime: details.closingTime,
          isActive: true,
        },
      ]);
    }

    setUsers((prev) => [...prev, user]);

    const safeUser = { ...user };
    delete safeUser.password;

    return { ok: true, user: safeUser };
  };

  const loginAccount = (email, password, role) => {
    const user = users.find(
      (u) =>
        u.email === email.trim().toLowerCase() &&
        u.password === password &&
        u.role === role
    );

    if (!user) {
      return {
        ok: false,
        message:
          "Account not found. Please register first or check your login details and role.",
      };
    }

    const safeUser = { ...user };
    delete safeUser.password;

    setProfile(safeUser);

    return { ok: true, user: safeUser };
  };

  const logout = () => setProfile(null);

  const currentShop =
    shops.find(
      (s) => s.id === profile?.shopId && s.ownerId === profile?.id
    ) || null;

  const myProducts = useMemo(
    () => products.filter((p) => p.shopId === profile?.shopId),
    [products, profile]
  );

  const myOrders = useMemo(() => {
    if (!profile) return [];

    return profile.role === "SHOPKEEPER"
      ? orders.filter((o) => o.shopId === profile.shopId)
      : orders.filter((o) => o.customerId === profile.id);
  }, [orders, profile]);

  const addProduct = (product) => {
    if (profile?.role !== "SHOPKEEPER" || !currentShop) {
      throw new Error(
        "Please log in as a shopkeeper with a registered shop."
      );
    }

    const stock = Number(
      product.totalStock ?? product.availableStock ?? 0
    );

    if (
      !product.productName?.trim() ||
      !Number.isFinite(Number(product.price)) ||
      Number(product.price) < 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      throw new Error(
        "Enter a product name, valid price and whole-number stock."
      );
    }

    setProducts((prev) => [
      {
        ...product,
        id: makeId("product"),
        shopId: currentShop.id,
        shopName: currentShop.shopName,
        price: Number(product.price),
        totalStock: stock,
        availableStock: stock,
        isActive: true,
      },
      ...prev,
    ]);
  };

  const updateProduct = (productId, updates) => {
    if (profile?.role !== "SHOPKEEPER" || !currentShop) return;

    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId && p.shopId === currentShop.id
          ? {
              ...p,
              ...updates,
              price:
                updates.price === undefined
                  ? p.price
                  : Number(updates.price),
              totalStock:
                updates.totalStock === undefined
                  ? p.totalStock
                  : Number(updates.totalStock),
              availableStock:
                updates.availableStock === undefined
                  ? p.availableStock
                  : Number(updates.availableStock),
            }
          : p
      )
    );
  };

  // Permanently delete only the logged-in shopkeeper's product.
  const deleteProduct = (productId) => {
    if (profile?.role !== "SHOPKEEPER" || !currentShop) return;

    const product = products.find(
      (p) => p.id === productId && p.shopId === currentShop.id
    );

    if (!product) return;

    setProducts((prev) =>
      prev.filter(
        (p) => !(p.id === productId && p.shopId === currentShop.id)
      )
    );

    // Remove this product from customers' saved carts too.
    users.forEach((user) => {
      const cartKey = `qf_cart_v2_${user.id}`;

      try {
        const cart = JSON.parse(localStorage.getItem(cartKey) || "[]");
        const updatedCart = cart.filter((item) => item.id !== productId);

        localStorage.setItem(cartKey, JSON.stringify(updatedCart));
      } catch {
        // Ignore invalid cart data.
      }
    });
  };

  const setProductActive = (productId, isActive) => {
    if (!currentShop) return;

    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId && p.shopId === currentShop.id
          ? { ...p, isActive }
          : p
      )
    );
  };

  const updateShop = (updates) => {
    if (!currentShop) return;

    setShops((prev) =>
      prev.map((s) =>
        s.id === currentShop.id && s.ownerId === profile.id
          ? { ...s, ...updates }
          : s
      )
    );
  };

  const placeOrders = (items, customer) => {
    if (profile?.role !== "CUSTOMER") {
      throw new Error(
        "Please log in with a customer account before reserving."
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("Your cart is empty.");
    }

    if (
      !customer?.name?.trim() ||
      !/^[0-9]{10}$/.test(customer.phone || "")
    ) {
      throw new Error(
        "Enter a valid customer name and 10-digit phone number."
      );
    }

    const grouped = new Map();

    for (const item of items) {
      if (
        !item.shopId ||
        !shops.some(
          (s) => s.id === item.shopId && s.isActive !== false
        )
      ) {
        throw new Error(
          "A cart item belongs to an unavailable shop. Please refresh your cart."
        );
      }

      if (
        !item.id ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) < 1 ||
        !Number.isFinite(Number(item.price)) ||
        Number(item.price) < 0
      ) {
        throw new Error(
          "A cart item has invalid details. Please remove it and add it again."
        );
      }

      const key = item.shopId;

      if (!grouped.has(key)) {
        grouped.set(key, []);
      }

      grouped.get(key).push({
        ...item,
        quantity: Number(item.quantity),
        price: Number(item.price),
      });
    }

    const now = Date.now();

    const newOrders = [...grouped.entries()].map(
      ([shopId, shopItems]) => {
        const shop = shops.find((s) => s.id === shopId);

        const id = `QF-${now}-${makeId("r")
          .slice(-8)
          .toUpperCase()}`;

        return {
          id,
          shopId,
          shopName: shop.shopName,
          customerId: profile.id,
          customer: {
            name: customer.name.trim(),
            phone: customer.phone,
          },
          items: shopItems,
          total: shopItems.reduce(
            (sum, item) => sum + item.price * item.quantity,
            0
          ),
          status: "PENDING",
          createdAt: new Date(now).toISOString(),
          expiresAt: new Date(
            now + 5 * 60 * 60 * 1000
          ).toISOString(),
        };
      }
    );

    setOrders((prev) => [...newOrders, ...prev]);

    return newOrders;
  };

  const value = {
    users,
    shops,
    products,
    setProducts,
    orders,
    setOrders,
    profile,
    setProfile,
    currentShop,
    myProducts,
    myOrders,
    registerAccount,
    loginAccount,
    logout,
    addProduct,
    updateProduct,
    deleteProduct,
    setProductActive,
    updateShop,
    placeOrders,
  };

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
}

export const useAppData = () => {
  const context = useContext(DataContext);

  if (!context) {
    throw new Error(
      "useAppData must be used inside AppDataProvider"
    );
  }

  return context;
};