export function BrandDog() {
  return (
    <svg className="brand-dog" width="53" height="42" viewBox="0 0 64 50" fill="none" stroke="currentColor"
      strokeWidth="2.15" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 20c-3 1-11 2-13-4l-1-4 7-1c2-7 13-8 17 0 2 3 2 7 7 8 6 1 10-2 16 2 5-2 9-7 7-12 7 5 2 14-3 16 2 5-1 9 3 15 2 4-2 5-5 3l-8-10c-5 2-11 1-15 0l-6 10c-4 3-7 1-5-3l3-9c-3-4-4-8-4-11Z" />
      <path d="M18 10c-2 5-2 13 3 13 6-1 5-8 3-11m-2 19-8 4c-3 1-5-2-2-5l7-6m25 10-4 7c-1 3 3 4 5 2l4-5" />
      <circle cx="13" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <path d="M4 12h4l-2 4" fill="currentColor" />
    </svg>
  );
}

export function BrandLogo({ admin = false }: { admin?: boolean }) {
  return (
    <>
      <BrandDog />
      <span className="brand-type">WAN MEMORY{admin && <small>PRODUCTION ADMIN</small>}</span>
    </>
  );
}
