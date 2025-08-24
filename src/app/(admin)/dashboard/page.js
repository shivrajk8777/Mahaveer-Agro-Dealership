"use client";
import Image from 'next/image';
import { useEffect, useState } from 'react';


const Dashboard = () => {
  const [dealerStatus, setDealerStatus] = useState(null);
  const [role, setRole] = useState(null);

  useEffect(() => {
    const run = async () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
        if (!token) return;
        const res = await fetch('/api/dealers/status', { headers: { Authorization: `Bearer ${token}` } });
        const data = await res.json();
        if (res.ok && data.success) setDealerStatus(data.status);
      } catch {}
    };
    run();
  }, []);

  useEffect(() => {
    const fetchRole = async () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
        if (!token) return;
        const r = await fetch('/api/auth', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
        const json = await r.json();
        if (json?.success) setRole((json.user?.role || '').toLowerCase());
      } catch {}
    };
    fetchRole();
  }, []);

  return (
    <div className="flex-1 flex flex-col p-4 sm:p-6 md:p-8 gap-8">
      {/* Dealer/Distributor: show pending/info message only */}
      {(role === 'dealer' || role === 'distributor') ? (
        <>
          {dealerStatus && dealerStatus !== 'approved' ? (
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg">
              Your application is <strong>pending approval</strong>. You will be notified once approved.
            </div>
          ) : (
            <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded-lg">
              Welcome! Your account is active. You will see more options here once additional permissions are granted.
            </div>
          )}
        </>
      ) : null}
      {/* Search & Date Row */}
      {(role !== 'dealer' && role !== 'distributor') && (
      <div className="flex flex-wrap justify-between gap-4 items-center">
        {/* Search */}
        <div className="flex items-center flex-1 bg-gray-100 rounded-xl px-4 py-2 shadow">
          <input
            type="text"
            placeholder="Search"
            className="w-full bg-transparent placeholder-gray-500 outline-none text-sm md:text-base p-2"
          />
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-5 h-5 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        {/* Date */}
        <div className="text-sm md:text-base text-gray-600 whitespace-nowrap">
          Friday, <span className="font-semibold">25 July 2025</span>
        </div>
      </div>
      )}

      {/* Energy Cards */}
      {(role !== 'dealer' && role !== 'distributor') && (
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {/* Card Template */}
        {[
          {
            label: "Living Room",
            energy: "174 kWh",
            color: "indigo",
            icon: (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M3 21v-7a4 4 0 014-4h10a4 4 0 014 4v7"
              />
            ),
          },
          {
            label: "Bedroom",
            energy: "196 kWh",
            color: "purple",
            icon: (
              <>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M7 11V7a4 4 0 118 0v4"
                />
                <rect x="6" y="11" width="12" height="6" rx="2" ry="2" />
              </>
            ),
          },
          {
            label: "Study Room",
            energy: "289 kWh",
            color: "orange",
            icon: (
              <>
                <rect width="14" height="14" x="5" y="5" rx="2" ry="2" />
                <path d="M9 5v14M15 5v14" />
              </>
            ),
          },
          {
            label: "Kitchen",
            energy: "201 kWh",
            color: "yellow",
            icon: (
              <>
                <rect x="7" y="9" width="10" height="8" rx="1" ry="1" />
                <path d="M9 9v-1a3 3 0 016 0v1M7 17h10" />
              </>
            ),
          },
        ].map((room, index) => (
          <div
            key={index}
            className="neu-card p-4 rounded-xl min-w-[140px] bg-white flex items-center gap-4 shadow-md"
          >
            <div className={`p-2 bg-${room.color}-100 rounded-full`}>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className={`w-6 h-6 text-${room.color}-600`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                {room.icon}
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-600 font-semibold mb-1">
                {room.label}
              </p>
              <p className="font-bold text-xl">{room.energy}</p>
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Welcome Card */}
      {(role !== 'dealer' && role !== 'distributor') && (
      <div className="bg-white rounded-xl p-6 shadow flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="w-16 h-16 rounded-full overflow-hidden flex-shrink-0">
          <Image
            width={150}
            height={50}
            src="https://storage.googleapis.com/workspace-0f70711f-8b4e-4d94-86f1-2a93ccde5887/image/cd9e4f22-c997-4140-a19c-bd56553219ff.png"
            alt="Annie's avatar"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="text-gray-600">
          <h2 className="text-xl font-bold text-gray-700 mb-1">Welcome Annie!</h2>
          <p className="text-sm">You re all set up.</p>
        </div>
      </div>
      )}





    </div>
  );
};

export default Dashboard;
