import Image from 'next/image';

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#2563FF] px-6">
      <h1 className="w-full max-w-2xl">
        <Image
          src="/logos/burneeys-transparent.svg"
          alt="Burneeys"
          width={1552}
          height={241}
          className="h-auto w-full"
        />
      </h1>
    </main>
  );
}
