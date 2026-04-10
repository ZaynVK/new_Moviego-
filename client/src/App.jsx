import React from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Loading from "./components/Loading";

import Home from "./pages/Home";
import Movies from "./pages/Movies";
import MovieDetails from "./pages/MovieDetails";
import SeatLayout from "./pages/SeatLayout";
import MyBookings from "./pages/MyBookings";
import Favorite from "./pages/Favorite";
import Layout from "./pages/admin/Layout";
import Dashboard from "./pages/admin/Dashboard";
import AddShows from "./pages/admin/AddShows";
import ListShows from "./pages/admin/ListShows";
import ListBookings from "./pages/admin/ListBookings";
import { useAppContext } from "./context/AppContext";
import { SignIn } from "@clerk/clerk-react";

const AdminAccessState = ({ title, description }) => (
  <div className="flex min-h-screen items-center justify-center px-6">
    <div className="max-w-md text-center">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-3 text-sm text-gray-600">{description}</p>
    </div>
  </div>
);

const App = () => {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");
  const { user, isAdmin, isAdminLoading } = useAppContext();

  const getAdminElement = () => {
    if (!user) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen">
          <SignIn fallbackRedirectUrl={"/admin"} />
        </div>
      );
    }

    if (isAdminLoading) {
      return (
        <AdminAccessState
          title="Checking Admin Access"
          description="Verifying whether your account can access the admin dashboard."
        />
      );
    }

    if (!isAdmin) {
      return (
        <AdminAccessState
          title="Unauthorized"
          description="You are not authorized to access the admin dashboard."
        />
      );
    }

    return <Layout />;
  };

  return (
    <div className="min-h-screen bg-white overflow-x-hidden text-black">
      <Toaster />

      {!isAdminRoute && <Navbar />}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/movies" element={<Movies />} />
        <Route path="/movies/:id" element={<MovieDetails />} />
        <Route path="/movies/:id/:date" element={<SeatLayout />} />
        <Route path="/my-bookings" element={<MyBookings />} />
        <Route path="/loading/:nextUrl" element={<Loading />} />
        <Route path="/favorite" element={<Favorite />} />
        <Route
          path="/admin/*"
          element={
            user ? (
              <Layout />
            ) : (
              <div className="flex flex-col items-center justify-center min-h-screen">
                <SignIn fallbackRedirectUrl={"/admin"} />
              </div>
            )
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="add-shows" element={<AddShows />} />
          <Route path="list-shows" element={<ListShows />} />
          <Route path="list-bookings" element={<ListBookings />} />
        </Route>
      </Routes>

      {!isAdminRoute && <Footer />}
    </div>
  );
};

export default App;
