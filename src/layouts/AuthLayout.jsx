import { Outlet } from "react-router-dom";

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-[#F5EFE3] text-[#102B50] transition-colors dark:bg-[#0B1324] dark:text-[#F5EFE3]">
      <Outlet />
    </div>
  );
}
