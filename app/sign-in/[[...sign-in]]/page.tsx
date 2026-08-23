import { SignIn } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center">
      <SignIn />
    </div>
  );
}
