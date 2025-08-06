"use client";
import Image from 'next/image';
import { LuBox } from "react-icons/lu";
import { MdOutlineAgriculture } from "react-icons/md";
import { FaRegUser } from "react-icons/fa6";
import { MdCurrencyRupee } from "react-icons/md";





const DealershipDashboard = () => {
  return (
    <div className="flex-1 flex flex-col p-4 sm:p-6 md:p-8 gap-8">
      {/* Search & Date Row */}
      {/* <div className="flex flex-wrap justify-between gap-4 items-center">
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

        <div className="text-sm md:text-base text-gray-600 whitespace-nowrap">
          Friday, <span className="font-semibold">25 July 2025</span>
        </div>
      </div> */}

      {/* Energy Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {/* Card Template */}
        {[
          {
            label: "available stock",
            energy: "500",
            color: "green",
            icon: (
              <>
                <LuBox size={22} />

              </>
            ),
          },
          {
            label: "Registered Users",
            energy: "196 ",
            color: "green",
            icon: (
              <>
              <FaRegUser size={20} />
              </>
            ),
          },
          {
            label: "Products",
            energy: "289",
            color: "green",
            icon: (
              <>
              <MdOutlineAgriculture size={25} />
              </>
            ),
          },
          {
            label: "Profit",
            energy: "201",
            color: "yellow",
            icon: (
              <>
                <MdCurrencyRupee size={22} />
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

      {/* Welcome Card */}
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





    </div>
  );
};

export default DealershipDashboard;
