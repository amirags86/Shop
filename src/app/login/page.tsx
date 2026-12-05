import type { Metadata } from "next";
import Login from "./Login";
export const metadata: Metadata = {
  title: "ورود و ثبت نام",
  description: "وارد حساب کاربری خود شوید تا به دوره‌ها، پیشرفت یادگیری و امکانات ویژه دسترسی پیدا کنید. ",
};

export default function LoginPage() {
 
  return (
    <Login />
  );
}