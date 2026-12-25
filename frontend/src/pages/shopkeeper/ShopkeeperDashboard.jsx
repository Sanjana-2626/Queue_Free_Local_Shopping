import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppData } from "../../context/AppDataContext";
import { Html5QrcodeScanner } from "html5-qrcode";
import "../workflow.css";
import "./ShopkeeperDashboard.css";
function Scanner({ onResult }) {
  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      "qf-reader",
      {
        fps: 8,
        qrbox: { width: 220, height: 220 },
      },
      false
    );

    scanner.render(
      (text) => {
        onResult(text);
        scanner.clear().catch(() => {});
      },
      () => {}
    );

    return () => {
      scanner.clear().catch(() => {});
    };
  }, [onResult]);

  return <div id="qf-reader" />;
}

const emptyForm = {
  productName: "",
  category: "Grocery",
  description: "",
  price: "",
  totalStock: "",
  imageUrl: "",
};

export default function ShopkeeperDashboard() {
  const {
    myProducts,
    addProduct,
    updateProduct,
    deleteProduct,
    setProductActive,
    myOrders,
    setOrders,
    currentShop,
    updateShop,
    logout,
  } = useAppData();

  const navigate = useNavigate();

  const [tab, setTab] = useState("overview");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [scan, setScan] = useState("");
  const [notice, setNotice] = useState("");

  const handleScanResult = useCallback((text) => {
    setScan(text);
  }, []);

  const [shopForm, setShopForm] = useState({
    shopName: currentShop?.shopName || "",
    phone: currentShop?.phone || "",
    address: currentShop?.address || "",
    category: currentShop?.category || "Grocery",
    openingTime: currentShop?.openingTime || "09:00",
    closingTime: currentShop?.closingTime || "21:00",
  });

  const startEdit = (product) => {
    setEditingId(product.id);

    setForm({
      productName: product.productName || "",
      category: product.category || "Grocery",
      description: product.description || "",
      price: String(product.price ?? ""),
      totalStock: String(
        product.totalStock ?? product.availableStock ?? 0
      ),
      imageUrl: product.imageUrl || "",
    });

    setTab("add");
    setNotice(`Editing ${product.productName}.`);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
    setTab("products");
    setNotice("");
  };

  const handleDelete = (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${product.productName}"?`
    );

    if (!confirmed) return;

    deleteProduct(product.id);

    if (editingId === product.id) {
      setEditingId(null);
      setForm(emptyForm);
    }

    setNotice(`${product.productName} has been deleted.`);
  };

  const saveProduct = (e) => {
    e.preventDefault();

    const price = Number(form.price);
    const newTotal = Number(form.totalStock);

    if (!Number.isFinite(price) || price < 0) {
      setNotice("Please enter a valid product price.");
      return;
    }

    if (!Number.isInteger(newTotal) || newTotal < 0) {
      setNotice("Please enter a valid whole-number stock.");
      return;
    }

    if (editingId) {
      const existing = myProducts.find(
        (p) => p.id === editingId
      );

      if (!existing) {
        setNotice("Product not found. Please refresh and try again.");
        return;
      }

      const oldTotal = Number(
        existing.totalStock ?? existing.availableStock ?? 0
      );

      const oldAvailable = Number(
        existing.availableStock ?? oldTotal
      );

      const reserved = Math.max(0, oldTotal - oldAvailable);

      if (newTotal < reserved) {
        setNotice(
          `Stock cannot be lower than ${reserved} already reserved item(s).`
        );
        return;
      }

      updateProduct(editingId, {
        ...form,
        price,
        totalStock: newTotal,
        availableStock: newTotal - reserved,
      });

      setNotice("Product updated successfully.");
    } else {
      addProduct({
        ...form,
        price,
        totalStock: newTotal,
        availableStock: newTotal,
      });

      setNotice("Product added to your shop.");
    }

    setForm(emptyForm);
    setEditingId(null);
    setTab("products");
  };

  const verify = () => {
    let data;

    try {
      data = JSON.parse(scan);
    } catch {
      setNotice(
        "Invalid QR token. Please scan the customer's reservation QR."
      );
      return;
    }

    const order = myOrders.find(
      (o) => o.id === data.orderId && o.shopId === data.shopId
    );

    if (!order) {
      setNotice(
        "Reservation not found for your shop. Please scan the QR issued for this shop."
      );
      return;
    }

    if (data.expiresAt !== order.expiresAt) {
      setNotice(
        "QR token details do not match this reservation."
      );
      return;
    }

    if (order.status === "COLLECTED") {
      setNotice("This reservation has already been collected.");
      return;
    }

    if (
      order.status === "EXPIRED" ||
      Date.now() > new Date(order.expiresAt).getTime()
    ) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? { ...o, status: "EXPIRED" }
            : o
        )
      );

      setNotice(
        "Pickup token has expired. This reservation cannot be collected."
      );
      return;
    }

    if (order.status !== "PENDING") {
      setNotice(
        `This reservation is ${String(order.status).toLowerCase()}.`
      );
      return;
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              status: "COLLECTED",
              collectedAt: new Date().toISOString(),
            }
          : o
      )
    );

    setNotice(
      "QR verified successfully. Reservation marked as collected."
    );
  };

  return (
    <main className="wf-page">
      <div className="wf-wrap">
        <div className="wf-heading">
          <div>
            <h1>
              {currentShop?.shopName || "Shopkeeper Dashboard"}
            </h1>
            <p className="wf-muted">
              Manage only your shop's inventory and reservations.
            </p>
          </div>

          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
          >
            Logout
          </button>
        </div>

        <nav className="wf-tabs">
          {[
            "overview",
            "products",
            "add",
            "orders",
            "verify",
            "shop",
          ].map((t) => (
            <button
              className={tab === t ? "selected" : ""}
              onClick={() => {
                if (t !== "add") {
                  setEditingId(null);
                  setForm(emptyForm);
                }

                setTab(t);
                setNotice("");
              }}
              key={t}
            >
              {{
                overview: "Overview",
                products: "My products",
                add: "Add product",
                orders: "Reservations",
                verify: "QR verification",
                shop: "Shop details",
              }[t]}
            </button>
          ))}
        </nav>

        {notice && <p className="wf-success">{notice}</p>}

        {tab === "overview" && (
          <div className="wf-stats">
            <div className="wf-card">
              <small>Active products</small>
              <h2>
                {
                  myProducts.filter(
                    (p) => p.isActive !== false
                  ).length
                }
              </h2>
            </div>

            <div className="wf-card">
              <small>My reservations</small>
              <h2>{myOrders.length}</h2>
            </div>

            <div className="wf-card">
              <small>Pending pickup</small>
              <h2>
                {
                  myOrders.filter(
                    (o) => o.status === "PENDING"
                  ).length
                }
              </h2>
            </div>
          </div>
        )}

        {tab === "products" && (
  <section className="wf-card">
    <div className="wf-heading">
      <h2>My shop inventory</h2>

      <button
        className="wf-primary"
        onClick={() => {
          setEditingId(null);
          setForm(emptyForm);
          setTab("add");
        }}
      >
        + Add product
      </button>
    </div>

    {myProducts.length ? (
      <div className="shopkeeper-products-grid">
        {myProducts.map((p) => (
          <article className="shopkeeper-product-card" key={p.id}>
            <div className="shopkeeper-product-image">
              {p.imageUrl ? (
                <img
                  src={p.imageUrl}
                  alt={p.productName}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                    e.currentTarget.nextElementSibling.style.display = "flex";
                  }}
                />
              ) : null}

              <div
                className="shopkeeper-image-placeholder"
                style={{ display: p.imageUrl ? "none" : "flex" }}
              >
                No image available
              </div>
            </div>

            <div className="shopkeeper-product-info">
              <small>{p.category}</small>
              <h3>{p.productName}</h3>
              <p>{p.description || "No description added"}</p>

              <div className="shopkeeper-product-details">
                <strong>₹{p.price}</strong>
                <span>Stock: {p.availableStock}</span>
              </div>

              <span className={p.isActive === false ? "inactive-label" : "active-label"}>
                {p.isActive === false ? "Inactive" : "Active"}
              </span>

              <div className="shopkeeper-product-actions">
                <button onClick={() => startEdit(p)}>Edit</button>

                {p.isActive === false ? (
                  <button
                    onClick={() => {
                      setProductActive(p.id, true);
                      setNotice("Product activated.");
                    }}
                  >
                    Activate
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setProductActive(p.id, false);
                      setNotice("Product deactivated.");
                    }}
                  >
                    Deactivate
                  </button>
                )}

                <button
                  className="delete-product-btn"
                  onClick={() => handleDelete(p)}
                >
                  Delete
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    ) : (
      <p>You have not added any products yet.</p>
    )}
  </section>
)}

        {tab === "add" && (
          <form
            className="wf-card wf-form"
            onSubmit={saveProduct}
          >
            <h2>
              {editingId
                ? "Edit product"
                : `Add product to ${
                    currentShop?.shopName || "your shop"
                  }`}
            </h2>

            <label>
              Product name
              <input
                required
                value={form.productName}
                onChange={(e) =>
                  setForm({
                    ...form,
                    productName: e.target.value,
                  })
                }
              />
            </label>

            <label>
              Category
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({
                    ...form,
                    category: e.target.value,
                  })
                }
              >
                {[
                  "Grocery",
                  "Electronics",
                  "Stationery",
                  "Clothing",
                  "Fruits and Vegetables",
                  "General Store",
                  "Home Needs",
                  "Other",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>

            <label>
              Description
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm({
                    ...form,
                    description: e.target.value,
                  })
                }
              />
            </label>

            <div className="wf-two">
              <label>
                Price (₹)
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      price: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                Stock
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={form.totalStock}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      totalStock: e.target.value,
                    })
                  }
                />
              </label>
            </div>

            <label>
              Image URL
              <input
                type="url"
                value={form.imageUrl}
                onChange={(e) =>
                  setForm({
                    ...form,
                    imageUrl: e.target.value,
                  })
                }
              />
            </label>

            <div
              className="wf-actions"
              style={{
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <button className="wf-primary" type="submit">
                {editingId ? "Update product" : "Save product"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        )}

        {tab === "orders" && (
          <section className="wf-card">
            <h2>Reservations for your shop</h2>

            {myOrders.length ? (
              myOrders.map((o) => (
                <div
                  className="wf-row wf-product-row"
                  key={o.id}
                >
                  <span>
                    <b>{o.id}</b>
                    <small>
                      {o.customer.name} · ₹{o.total} ·{" "}
                      {o.items.length} item(s)
                    </small>
                  </span>

                  <span className="wf-pill">{o.status}</span>
                </div>
              ))
            ) : (
              <p>No reservations for your shop yet.</p>
            )}
          </section>
        )}

        {tab === "verify" && (
          <section className="wf-card">
            <h2>Scan pickup QR</h2>

            <p className="wf-muted">
              Scan the QR token shown in the customer's reservation
              page.
            </p>

            <Scanner onResult={handleScanResult} />

            <textarea
              placeholder="Scanned QR data"
              value={scan}
              onChange={(e) => setScan(e.target.value)}
            />

            <button className="wf-primary" onClick={verify}>
              Verify reservation
            </button>
          </section>
        )}

        {tab === "shop" && (
          <form
            className="wf-card wf-form"
            onSubmit={(e) => {
              e.preventDefault();
              updateShop(shopForm);
              setNotice("Shop details updated.");
            }}
          >
            <h2>Shop details</h2>

            <label>
              Shop name
              <input
                required
                value={shopForm.shopName}
                onChange={(e) =>
                  setShopForm({
                    ...shopForm,
                    shopName: e.target.value,
                  })
                }
              />
            </label>

            <label>
              Phone
              <input
                required
                value={shopForm.phone}
                onChange={(e) =>
                  setShopForm({
                    ...shopForm,
                    phone: e.target.value,
                  })
                }
              />
            </label>

            <label>
              Address
              <input
                required
                value={shopForm.address}
                onChange={(e) =>
                  setShopForm({
                    ...shopForm,
                    address: e.target.value,
                  })
                }
              />
            </label>

            <label>
              Category
              <input
                required
                value={shopForm.category}
                onChange={(e) =>
                  setShopForm({
                    ...shopForm,
                    category: e.target.value,
                  })
                }
              />
            </label>

            <div className="wf-two">
              <label>
                Opens
                <input
                  type="time"
                  value={shopForm.openingTime}
                  onChange={(e) =>
                    setShopForm({
                      ...shopForm,
                      openingTime: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                Closes
                <input
                  type="time"
                  value={shopForm.closingTime}
                  onChange={(e) =>
                    setShopForm({
                      ...shopForm,
                      closingTime: e.target.value,
                    })
                  }
                />
              </label>
            </div>

            <button className="wf-primary">
              Save shop details
            </button>
          </form>
        )}
      </div>
    </main>
  );
}