export default function GlobalWallPage() {
  return (
    <main>
      <h1 className="text-3xl font-semibold">Mur public global</h1>
      <p className="mt-2 text-muted-foreground">Sélection de souvenirs validés, partagés avec consentement.</p>
      <div className="mt-8 rounded-xl border border-dashed p-8 text-sm text-muted-foreground">
        Squelette MVP — le mur global affiche les contenus promus et validés (visibilité publique). À brancher sur `media_wall_placements` + filtre `WallType=GLOBAL`.
      </div>
    </main>
  );
}
