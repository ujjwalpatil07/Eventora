import { Asterisk, Sparkle, Star } from "lucide-react";

function TicketArtwork() {
  return (
    <div aria-hidden="true" className="relative mb-10 h-36 w-64">
      <div className="ticket absolute top-3 left-14 rotate-12 bg-[#bca3ff]">
        <Asterisk size={72} strokeWidth={3} />
      </div>
      <div className="ticket absolute bottom-1 left-4 -rotate-12 bg-[#e2fb82]">
        <Star size={54} fill="currentColor" strokeWidth={1.5} />
      </div>
      <Sparkle
        className="absolute -left-3 top-2"
        size={31}
        fill="currentColor"
      />
      <Sparkle
        className="absolute -right-2 bottom-1"
        size={22}
        fill="currentColor"
      />
    </div>
  );
}

export default function App() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-[#faf8ff] px-6 py-14 text-center text-[#21183a]">
      <TicketArtwork />
      <h1 className="text-[clamp(3.75rem,13vw,7.5rem)] leading-none font-black tracking-[-0.075em]">
        Eventora
      </h1>
      <p className="mt-6 max-w-sm text-lg leading-relaxed text-[#554e69] sm:text-xl">
        Discover live events and book tickets for your next night out.
      </p>
      <p className="mt-9 flex items-center gap-2 rounded-full bg-[#eae2ff] px-5 py-2.5 text-xs font-bold tracking-[0.15em] text-[#522ba8] uppercase">
        <span className="size-2 rounded-full bg-[#7940ec]" />
        Coming soon
      </p>
    </main>
  );
}
