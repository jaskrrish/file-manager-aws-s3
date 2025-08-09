"use client"
import NavBar from "@/components/nav";
import dynamic from "next/dynamic";

const FileBrowser = dynamic(() => import("@/components/file-browser"), { ssr: false });

export default function Home() {
  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="p-4">
        <FileBrowser />
      </main>
    </div>
  );
}
