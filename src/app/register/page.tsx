import Register from "./Register";

import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "فرم ثبت نام",
  description: "همین امروز ثبت‌نام کنید و اولین قدم را در یادگیری حرفه‌ای بردارید. عضویت رایگان و سریع! ",
};

export default function RegisterPage() {
  return (
    <Register />
  );
}