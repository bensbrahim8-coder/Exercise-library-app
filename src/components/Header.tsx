export default function Header() {
  const words = ["PERFORMANCE", "LONGEVITY", "CONFIDENCE"];
  return (
    <header className="flex flex-col items-center text-center gap-2 pt-8 pb-6">
      <h1 className="font-anton text-4xl sm:text-5xl tracking-wide">
        BSC <span className="text-brand-green">COMP SESSION</span>
      </h1>
      <p className="font-oswald text-xs sm:text-sm tracking-[0.2em] text-white/70">
        {words.map((word, i) => (
          <span key={word}>
            {word}
            {i < words.length - 1 && <span className="text-brand-green mx-2">|</span>}
          </span>
        ))}
      </p>
    </header>
  );
}
