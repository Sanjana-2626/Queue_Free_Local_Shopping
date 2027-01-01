import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppData } from "../../context/AppDataContext";
import { Html5QrcodeScanner, Html5QrcodeScanType } from "html5-qrcode";
import jsQR from "jsqr";
import "../workflow.css";
import "./ShopkeeperDashboard.css";
import { errorMessage } from "../../services/api";
import { registerShop } from "../../services/shopService";
import * as productService from "../../services/productService";
import * as orderService from "../../services/orderService";
function Scanner({ onResult }) {
  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      "qf-reader",
      {
        fps: 8,
        qrbox: { width: 220, height: 220 },
        // Image files are decoded with jsQR below, which reads these QR codes more reliably.
        supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA],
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

// Read the token from an uploaded QR screenshot.
async function decodeImage(file) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d");
  context.drawImage(bitmap, 0, 0);
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(data, width, height)?.data || "";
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
  const { logout } = useAppData();
  const navigate = useNavigate();

  const [tab, setTab] = useState("overview");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [scan, setScan] = useState("");
  const [verified, setVerified] = useState(null);
  const [scannerKey, setScannerKey] = useState(0);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const [status, setStatus] = useState("loading"); // loading | ready | noShop | error
  const [myProducts, setMyProducts] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [shopName, setShopName] = useState("");
  const [shopForm, setShopForm] = useState({
    shopName: "",
    phone: "",
    address: "",
    category: "Grocery",
    openingTime: "09:00",
    closingTime: "21:00",
  });

  const handleScanResult = useCallback((text) => {
    setScan(text);
  }, []);

  const load = useCallback(async () => {
    try {
      const products = await productService.getMyProducts();
      const data = await orderService.getShopReservations();
      setMyProducts(products.map((p) => ({ ...p, id: p._id })));
      setMyOrders(data.reservations);
      setShopName(data.shopName);
      setStatus("ready");
    } catch (error) {
      if (error.response?.status === 404) {
        setStatus("noShop");
      } else {
        setStatus("error");
        setNotice(errorMessage(error));
      }
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Run an API action, show the result and reload the latest data.
  const run = async (action, successMessage) => {
    setBusy(true);
    setNotice("");
    try {
      await action();
      await load();
      setNotice(successMessage);
      return true;
    } catch (error) {
      setNotice(errorMessage(error));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (product) => {
    setEditingId(product.id);
    setForm({
      productName: product.productName || "",
      category: product.category || "Grocery",
      description: product.description || "",
      price: String(product.price ?? ""),
      totalStock: String(product.totalStock),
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

  const saveProduct = async (e) => {
    e.preventDefault();

    const price = Number(form.price);
    const totalStock = Number(form.totalStock);

    if (!Number.isFinite(price) || price < 0) {
      setNotice("Please enter a valid product price.");
      return;
    }

    if (!Number.isInteger(totalStock) || totalStock < 0) {
      setNotice("Please enter a valid whole-number stock.");
      return;
    }

    const saved = await run(
      () =>
        editingId
          ? productService.updateProduct(editingId, {
              productName: form.productName,
              category: form.category,
              description: form.description,
              imageUrl: form.imageUrl,
              price,
            })
          : productService.addProduct({ ...form, price, totalStock }),
      editingId ? "Product updated successfully." : "Product added to your shop."
    );

    if (saved) {
      setForm(emptyForm);
      setEditingId(null);
      setTab("products");
    }
  };

  const offlineSale = (product) => {
    const input = window.prompt(`Units of "${product.productName}" sold in the shop:`, "1");
    if (input === null) return;
    run(() => productService.recordOfflineSale(product.id, Number(input)), "Offline sale recorded.");
  };

  const uploadQR = async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setNotice("");
    setVerified(null);
    const text = await decodeImage(file).catch(() => "");
    setScan(text);
    if (!text) setNotice("No QR code found in that image.");
  };

  const verify = async () => {
    setNotice("");
    setVerified(null);
    try {
      setVerified(await orderService.verifyQR(scan.trim()));
    } catch (error) {
      setNotice(errorMessage(error));
    }
  };

  const collect = async () => {
    const done = await run(
      () => orderService.confirmCollection(verified.reservationId),
      "Reservation marked as collected."
    );
    if (done) {
      setVerified(null);
      setScan("");
      setScannerKey((k) => k + 1);
    }
  };

  const createShop = (e) => {
    e.preventDefault();
    run(() => registerShop(shopForm), "Shop registered.");
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (status !== "ready") {
    return (
      <main className="wf-page">
        <div className="wf-wrap">
          <button onClick={handleLogout}>Logout</button>
          {notice && <p className="wf-success">{notice}</p>}
          {status === "loading" && <p>Loading your shop...</p>}
          {status === "noShop" && (
            <form className="wf-card wf-form" onSubmit={createShop}>
              <h2>Register your shop</h2>
              {[
                ["shopName", "Shop name", "text"],
                ["phone", "Phone", "tel"],
                ["address", "Address", "text"],
                ["category", "Category", "text"],
                ["openingTime", "Opens", "time"],
                ["closingTime", "Closes", "time"],
              ].map(([key, label, type]) => (
                <label key={key}>
                  {label}
                  <input
                    required
                    type={type}
                    value={shopForm[key]}
                    onChange={(e) => setShopForm({ ...shopForm, [key]: e.target.value })}
                  />
                </label>
              ))}
              <button className="wf-primary" disabled={busy}>Register shop</button>
            </form>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="wf-page">
      <div className="wf-wrap">
        <div className="wf-heading">
          <div>
            <h1>
              {shopName}
            </h1>
            <p className="wf-muted">
              Manage only your shop's inventory and reservations.
            </p>
          </div>

          <button onClick={handleLogout}>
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
                setVerified(null);
                setScan("");
                if (t !== "verify") load();
              }}
              key={t}
            >
              {{
                overview: "Overview",
                products: "My products",
                add: "Add product",
                orders: "Reservations",
                verify: "QR verification",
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
                    (o) => o.status === "RESERVED"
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
                <span>Available: {p.availableStock} · Reserved: {p.reservedStock}</span>
              </div>

              <span className={p.isActive === false ? "inactive-label" : "active-label"}>
                {p.isActive === false ? "Inactive" : "Active"}
              </span>

              <div className="shopkeeper-product-actions">
                <button onClick={() => startEdit(p)}>Edit</button>

                {p.isActive === false ? (
                  <button
                    onClick={() =>
                      run(() => productService.updateProduct(p.id, { isActive: true }), "Product activated.")
                    }
                  >
                    Activate
                  </button>
                ) : (
                  <button
                    onClick={() =>
                      run(() => productService.deactivateProduct(p.id), "Product deactivated.")
                    }
                  >
                    Deactivate
                  </button>
                )}

                <button onClick={() => offlineSale(p)} disabled={p.isActive === false}>
                  Offline sale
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
                    shopName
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
                  disabled={Boolean(editingId)}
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
              <button className="wf-primary" type="submit" disabled={busy}>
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
                  key={o.reservationId}
                >
                  <span>
                    <b>{o.reservationCode}</b>
                    <small>
                      {o.customer?.name} · {o.customer?.phone} · ₹{o.totalAmount} ·{" "}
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

            <Scanner key={scannerKey} onResult={handleScanResult} />

            <label>
              Or upload a QR image: <input type="file" accept="image/*" onChange={uploadQR} />
            </label>

            <textarea
              placeholder="Scanned QR data"
              value={scan}
              onChange={(e) => setScan(e.target.value)}
            />

            <button className="wf-primary" onClick={verify} disabled={!scan.trim()}>
              Verify reservation
            </button>

            {verified && (
              <div className="wf-card">
                <h3>{verified.reservationCode}</h3>
                {verified.items.map((i) => (
                  <p key={i.productId}>
                    {i.productName} × {i.quantity} — ₹{i.unitPrice * i.quantity}
                  </p>
                ))}
                <b>Collect ₹{verified.totalAmount}</b>
                <div>
                  <button className="wf-primary" onClick={collect} disabled={busy}>
                    Confirm collection
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

      </div>
    </main>
  );
}