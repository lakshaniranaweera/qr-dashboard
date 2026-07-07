import Link from "next/link";

const routes = [
  {
    href: "/user",
    title: "Submit Agreement",
    description: "Enter your 3-digit code and submit the agreement.",
  },
  {
    href: "/dashboard",
    title: "LED Wall Dashboard",
    description: "Full-screen live status board for the display.",
  },
  {
    href: "/admin",
    title: "Admin",
    description: "Manage users and the agreement (login required).",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-100 p-4 dark:bg-zinc-950">
      <div className="w-full max-w-md space-y-4">
        <h1 className="text-center text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Event Agreement Tracker
        </h1>
        {routes.map((route) => (
          <Link
            key={route.href}
            href={route.href}
            className="block rounded-xl bg-white p-5 shadow transition-shadow hover:shadow-md dark:bg-zinc-900"
          >
            <span className="text-lg font-medium text-zinc-900 dark:text-zinc-50">
              {route.title}
            </span>
            <p className="text-sm text-zinc-500">{route.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
