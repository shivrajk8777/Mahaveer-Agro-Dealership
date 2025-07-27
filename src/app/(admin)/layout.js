import Header from "../../components/header";

export default function AdminLayout({ children }) {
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