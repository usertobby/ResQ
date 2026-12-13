import type { Metadata } from "next";
import { LoginForm } from "@/presentation/features/auth/LoginForm";

export const metadata: Metadata = {
  title: "Masuk — ResQ",
  description: "Masuk untuk mengelola penyelamatan dan penyaluran surplus pangan di ResQ.",
};

export default function LoginPage() {
  return <LoginForm />;
}
