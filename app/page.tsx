import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <h1 className="text-3xl font-bold">Hello, Ahmed!</h1>
      <p className="text-lg text-zinc-600 dark:text-zinc-400">Welcome to the Stay2Gether app!</p>

      <Link href="/login">
        <button className="m-2 bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
          Login
        </button>

        <Link href="/signup">
          <button className="m-2 bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded">
            Signup
          </button>
        </Link>
      </Link>
    </div>
  );
}
