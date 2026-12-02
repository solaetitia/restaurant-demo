import { useState, useEffect } from "react";
import { dishes, deliveryInfo } from "./data";
import Menu from "./components/Menu";
import Cart from "./components/Cart";
import PaymentModal from "./components/PaymentModal";
import GroupOrderModal from "./components/split/GroupOrderModal";
import GuestPage from "./components/split/GuestPage";
import OrderDetail from "./components/split/OrderDetail";
import { computeSplit } from "./split/engine";
import { emptyGroup, groupPeople, groupReducer } from "./split/groupOrder";
import { orderSplit } from "./split/orders";
import { summary } from "./split/repayments";
import { groupStartedProps, logEvent, splitConfirmedProps } from "./split/tracking";
import { addToCart as addItem, cartItemCount } from "./utils/cartQuantity";
import { formatEuros } from "./utils/money";
import { newId } from "./utils/newId";
import { orderCharges } from "./utils/orderTotals";
import { navigate, useHashRoute } from "./utils/useHashRoute";
import { useStoredState } from "./utils/useStoredState";
import "./App.css";
import "./split.css";

export default function App() {
  const [cart, setCart] = useStoredState("roofood.cart", []);
  const [group, setGroup] = useStoredState("roofood.group", emptyGroup);
  const [tipCents, setTipCents] = useStoredState("roofood.tip", 0);
  const [orders, setOrders] = useStoredState("roofood.orders", []);
  const [selectedCategory, setSelectedCategory] = useState("Tout");
  const [modal, setModal] = useState(null); // "payment" | "group"
  const [cartOpen, setCartOpen] = useState(false);
  const [shareOnOpen, setShareOnOpen] = useState(false);
  const route = useHashRoute();
  const charges = orderCharges(cart, tipCents);

  useEffect(() => {
    if (!cartOpen) return;
    const onKeyDown = (e) => { if (e.key === "Escape") setCartOpen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cartOpen]);

  const act = (action) => setGroup((g) => groupReducer(g, action));

  function removeFromCart(id) {
    setCart((c) => c.filter((item) => item.id !== id));
    act({ type: "removeItem", itemId: id });
  }

  function addGuest(name) {
    let next = groupReducer(group, { type: "addGuest", name, id: newId() });
    if (!next.startedAt) {
      next = groupReducer(next, { type: "start", at: Date.now() });
      logEvent("group_order_started", groupStartedProps(next, cart, charges.totalCents));
    }
    setGroup(next);
  }

  function openPayment() {
    setCartOpen(false);
    if (group.guests.length) {
      const split = computeSplit({ cart, people: groupPeople(group), assignments: group.assignments, feeMode: group.feeMode, charges });
      logEvent("split_confirmed", splitConfirmedProps(group, split, Date.now()));
    }
    setModal("payment");
  }

  function completeOrder(order) {
    if (order.group.guests.length) setOrders((list) => [order, ...list.filter((o) => o.id !== order.id)]);
    setCart([]);
    setTipCents(0);
    setGroup({ ...emptyGroup, organizerName: order.group.organizerName });
  }

  function viewOrder(id, share) {
    setModal(null);
    setShareOnOpen(share);
    navigate(`/commande/${id}`);
  }

  const updateOrder = (id) => (change) => setOrders((list) => list.map((o) => (o.id === id ? change(o) : o)));
  const order = orders.find((o) => o.id === route.id);

  if (route.page === "lien") {
    return <div className="app"><GuestPage key={route.id} order={order} onUpdate={updateOrder(route.id)} /></div>;
  }

  const cartCount = cartItemCount(cart);
  const latest = orders[0];

  return (
    <div className="app">
      <header className="app-header">
        <div style={{display:"flex",alignItems:"center",gap:"12px"}}>
          <img src={`${import.meta.env.BASE_URL}deliveroo-logo.png`} alt="Deliveroo" height="36" />
          <h1>roo<span style={{color:"#1a271f"}}>food</span></h1>
          <span className="delivery-eta">
            <span className="eta-dot" />
            <span className="eta-icon">🛵</span>
            Livraison en {deliveryInfo.etaMin}–{deliveryInfo.etaMax} min
          </span>
        </div>
        <button
          type="button"
          className="cart-badge-wrapper"
          aria-label="Ta commande"
          aria-expanded={cartOpen}
          aria-controls="cart-panel"
          onClick={() => setCartOpen((open) => !open)}
        >
          <span className="cart-icon">🛒</span>
          {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
        </button>
      </header>

      <main className="app-main">
        {route.page === "commande" && order ? (
          <OrderDetail key={order.id} order={order} onUpdate={updateOrder(order.id)}
            startSharing={shareOnOpen} onSharingClosed={() => setShareOnOpen(false)} />
        ) : (
          <div className="split-home">
            {latest && (
              <button type="button" className="split-banner" onClick={() => viewOrder(latest.id, false)}>
                <span>Dernière commande {latest.id}</span>
                <strong>Reste à récupérer : {formatEuros(summary(orderSplit(latest), latest.repayments).remaining)}</strong>
              </button>
            )}
            <Menu
              dishes={dishes}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              onAddToCart={(dish) => setCart((c) => addItem(c, dish))}
            />
          </div>
        )}
      </main>
      <div
        className={`cart-backdrop ${cartOpen ? "cart-backdrop--visible" : ""}`}
        aria-hidden="true"
        onClick={() => setCartOpen(false)}
      />
      <Cart
        cart={cart}
        charges={charges}
        guestCount={group.guests.length}
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        onRemove={removeFromCart}
        onGroup={() => { setCartOpen(false); setModal("group"); }}
        onCheckout={openPayment}
      />
      {modal === "group" && (
        <GroupOrderModal cart={cart} group={group} charges={charges} onAction={act} onAddGuest={addGuest}
          onClose={() => setModal(null)} onCheckout={openPayment} />
      )}
      {modal === "payment" && (
        <PaymentModal cart={cart} group={group} charges={charges} onTip={setTipCents} onAction={act}
          onEditSplit={() => setModal("group")} onClose={() => setModal(null)}
          onPaid={completeOrder} onViewOrder={viewOrder} />
      )}
    </div>
  );
}
