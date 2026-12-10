import React from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Outlet,
  Link,
  useLocation,
} from "react-router-dom";
import { ShopProvider } from "./lib/state";
import { Guard, Empty, ActionLink, Toasts } from "./components/UI";
import {
  StoreLayout,
  MobileDock,
  ScrollTop,
  WorkspaceLayout,
} from "./components/Layout";
import { Home, Shop, ProductDetail, Sell } from "./pages/Shop";
import {
  Auth,
  AccountLayout,
  AccountHome,
  Addresses,
  Password,
  MyReviews,
  Wishlist,
} from "./pages/Account";
import { Cart, Checkout, Orders, OrderDetail } from "./pages/Checkout";
import {
  SellerHome,
  SellerProducts,
  SellerProductForm,
  SellerImages,
  SellerOrders,
  AdminHome,
  AdminUsers,
  AdminProducts,
  AdminCategories,
  AdminOrders,
  AdminOrderDetail,
  AdminPayments,
  AdminReviews,
} from "./pages/Workspace";
import "./styles.css";
const sellerLinks = [
  ["/seller", "chart", "Overview"],
  ["/seller/products", "box", "My products"],
  ["/seller/products/new", "plus", "Add product"],
  ["/seller/orders", "cart", "Orders"],
];
const adminLinks = [
  ["/admin", "chart", "Overview"],
  ["/admin/users", "user", "Users & sellers"],
  ["/admin/products", "box", "Products"],
  ["/admin/categories", "grid", "Categories"],
  ["/admin/orders", "cart", "Orders"],
  ["/admin/payments", "wallet", "Payments"],
  ["/admin/reviews", "star", "Reviews"],
];
function NotFound() {
  return (
    <div className="container section">
      <Empty
        icon="search"
        title="Page not found"
        description="The page you are looking for may have moved."
      >
        <ActionLink to="/">Back to homepage</ActionLink>
      </Empty>
    </div>
  );
}
function App() {
  const loc = useLocation(),
    dashboard = /^\/(seller|admin)(?:\/|$)/.test(loc.pathname);
  return (
    <>
      <ScrollTop />
      <Routes>
        <Route element={<StoreLayout />}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Shop />} />
          <Route path="products/:id" element={<ProductDetail />} />
          <Route path="sell" element={<Sell />} />
          <Route path="login" element={<Auth />} />
          <Route path="register" element={<Auth register />} />
          <Route
            element={
              <Guard>
                <Outlet />
              </Guard>
            }
          >
            <Route path="cart" element={<Cart />} />
            <Route path="wishlist" element={<Wishlist />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="account" element={<AccountLayout />}>
              <Route index element={<AccountHome />} />
              <Route path="addresses" element={<Addresses />} />
              <Route path="password" element={<Password />} />
              <Route path="reviews" element={<MyReviews />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route
          path="seller"
          element={
            <Guard role="seller">
              <WorkspaceLayout role="seller" links={sellerLinks} />
            </Guard>
          }
        >
          <Route index element={<SellerHome />} />
          <Route path="products" element={<SellerProducts />} />
          <Route path="products/new" element={<SellerProductForm />} />
          <Route path="products/:id/edit" element={<SellerProductForm />} />
          <Route path="products/:id/images" element={<SellerImages />} />
          <Route path="orders" element={<SellerOrders />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route
          path="admin"
          element={
            <Guard role="admin">
              <WorkspaceLayout role="admin" links={adminLinks} />
            </Guard>
          }
        >
          <Route index element={<AdminHome />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="orders/:id" element={<AdminOrderDetail />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="reviews" element={<AdminReviews />} />
          <Route path="reviews/:id" element={<AdminReviews />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      {!dashboard && <MobileDock />}
      <Toasts />
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <ShopProvider>
      <App />
    </ShopProvider>
  </BrowserRouter>,
);
