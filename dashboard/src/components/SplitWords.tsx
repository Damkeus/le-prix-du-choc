/** Découpe un texte en mots masqués, pour une révélation mot à mot (même procédé que la landing Orium). */
export function SplitWords({ text, className }: { text: string; className?: string }) {
  return (
    <>
      {text.split(" ").map((word, i) => (
        <span key={`${word}-${i}`} className="split-line">
          <span className={`split-word ${className ?? ""}`}>{word}</span>
          {" "}
        </span>
      ))}
    </>
  );
}
