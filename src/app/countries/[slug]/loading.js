export default function CountryLoading() {
  return (
    <div className="section section--tight" aria-busy="true" aria-live="polite">
      <div className="container">
        <p className="eyebrow">Loading country page</p>
        <div className="skeleton skeleton--title" />
        <div className="skeleton skeleton--text" />
        <div className="skeleton skeleton--block" />
        <p className="visually-hidden">The country page is being prepared.</p>
      </div>
    </div>
  );
}
