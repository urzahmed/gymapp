export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-screen max-w-md border-x border-[#1E222A] bg-ink pb-20">
      {children}
    </div>
  );
}
