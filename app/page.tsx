import GameSelectorApp from "@/components/game-selector-app";

export default async function Home(props: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const searchParams = props.searchParams ? await props.searchParams : undefined;
  const initialGameCode =
    typeof searchParams?.game === "string"
      ? searchParams.game.trim().toUpperCase()
      : undefined;

  return (
    <main className="relative h-svh overflow-hidden bg-background px-2 py-2 sm:px-5 sm:py-5 lg:px-8 lg:py-6">
      <div
        className="pointer-events-none absolute inset-0 opacity-65 [background:radial-gradient(circle_at_20%_15%,rgba(255,255,255,0.08),transparent_36%),radial-gradient(circle_at_85%_72%,rgba(255,255,255,0.06),transparent_40%)]"
        aria-hidden="true"
      />

      <div className="relative mx-auto flex h-full max-w-[100rem] items-stretch">
        <GameSelectorApp initialGameCode={initialGameCode} />
      </div>
    </main>
  );
}
