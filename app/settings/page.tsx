"use client";

import Link from "next/link";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { User, Mail, Shield } from "lucide-react";
import { useAuthStore } from "@/store/authStore";

export default function SettingsPage() {
  const user = useAuthStore((state) => state.user);
  const isSuper = user?.role === "superadmin";

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Settings</h1>
          <p className="text-gray-600">
            Your profile for this admin session.
            {isSuper ? (
              <>
                {" "}
                Account create, edit, password, and delete live on{" "}
                <Link href="/admin-users" className="font-semibold text-spiritual-purple hover:underline">
                  Create Admin Account
                </Link>
                .
              </>
            ) : null}
          </p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-md">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="w-6 h-6 text-spiritual-purple" />
            <div>
              <h2 className="text-2xl font-semibold text-gray-800">Signed in as</h2>
              <p className="text-sm text-gray-500">Your current admin session</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
              <p className="text-xs text-gray-500 inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" /> Name
              </p>
              <p className="mt-1 font-semibold text-gray-800">{user?.name || "—"}</p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
              <p className="text-xs text-gray-500 inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" /> Email
              </p>
              <p className="mt-1 font-semibold text-gray-800">{user?.email || "—"}</p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Role</p>
              <p className="mt-1 font-semibold capitalize text-gray-800">{user?.role || "—"}</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
