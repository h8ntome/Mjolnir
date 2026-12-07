export function BrandMark({ small = false }: { small?: boolean }) {
  return (
    <span className={`brand-glyph ${small ? 'brand-glyph-small' : ''}`} aria-hidden="true">
      <img className="brand-mark-img" src="/mjolnir-logo.png" alt="" width={32} height={32} />
    </span>
  );
}
