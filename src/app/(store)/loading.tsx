export default function Loading() {
  return (
    <div className="container-page grid min-h-[50vh] place-items-center" role="status" aria-label="Loading">
      <span className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-burgundy" />
    </div>
  );
}
