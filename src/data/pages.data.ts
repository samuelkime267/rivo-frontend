import ForgotPassword from "@/pages/auth/ForgotPassword";
import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";
import ResetPassword from "@/pages/auth/ResetPassword";
import VerifyEmail from "@/pages/auth/VerifyEmail";
import Dashboard from "@/pages/creator/Dashboard";
import Stream from "@/pages/creator/Stream";
import Homepage from "@/pages/Homepage";
import Watch from "@/pages/Watch";
import Notfound from "@/pages/Notfound";

export const pages = [
  {
    path: "/",
    Component: Homepage,
  },
  {
    path: "/watch/:playbackId",
    Component: Watch,
  },
  {
    path: "/auth/login",
    Component: Login,
  },
  {
    path: "/auth/register",
    Component: Register,
  },
  {
    path: "/auth/forgot-password",
    Component: ForgotPassword,
  },
  {
    path: "/auth/verify-email",
    Component: VerifyEmail,
  },
  {
    path: "/auth/reset-password/:token",
    Component: ResetPassword,
  },
  {
    path: "/creator/dashboard",
    Component: Dashboard,
  },
  {
    path: "/creator/stream",
    Component: Stream,
  },
  {
    path: "*",
    Component: Notfound,
  },
];
