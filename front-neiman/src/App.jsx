// src/App.jsx
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import Login from "./components/login/login.jsx";
import Panel from "./components/Invoices/Invoices.jsx";
import UserAuthentication from "./components/UserAuthentication.jsx";
import { useDispatch } from "react-redux";
import { useEffect } from "react";
import { hydrateAuth } from "./redux/users.slice";
import Providers from "./components/Providers/providers.jsx";
import Account from "./components/account/account.jsx";

export default function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    const saved = localStorage.getItem("user");
    if (saved) {
      dispatch(hydrateAuth(JSON.parse(saved)));
    }
  }, [dispatch]);

  function Protected() {
  return (
    <UserAuthentication>
      <Outlet />
    </UserAuthentication>
  );
}


  return (
    <div className="h-screen">
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<Protected />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Panel />} />
          <Route path="/account" element={<Account />} />
          <Route path="/providers" element={<Providers />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </div>
  );
}
