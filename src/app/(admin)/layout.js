"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "../../components/header";

export default function AdminLayout({ children }) {
    const router = useRouter();
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        const verify = async () => {
            const token = typeof window !== "undefined" ? localStorage.getItem("adminToken") : null;
            if (!token) {
                router.replace("/login");
                return;
            }
            try {
                const res = await fetch("/api/auth", {
                    headers: { Authorization: `Bearer ${token}` },
                    cache: "no-store",
                });
                const data = await res.json();
                if (!data?.success) {
                    localStorage.removeItem("adminToken");
                    router.replace("/login");
                } else {
                    setChecking(false);
                }
            } catch (e) {
                router.replace("/login");
            }
        };
        verify();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (checking) {
        return (
            <div className="flex h-screen items-center justify-center">
                <div className="text-gray-600">Checking authorization...</div>
            </div>
        );
    }

    return (
        <div
            className="antialiased h-full"
        >
            <div className="flex h-screen font-sans text-gray-700">
                {/* Sidebar/Topbar - Fixed */}
                <div className="z-50 w-full lg:w-64 fixed lg:static">
                    <Header />
                </div>

                {/* Main Content - Scrollable */}
                <main className="flex-1 overflow-y-auto  bg-[#e9e9e9] p-4 sm:p-6 md:p-8">
                    {children}
                </main>
            </div>
        </div>
    );
}