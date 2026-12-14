export function UniverseMark() {
  return (
    <svg className="universe-mark" viewBox="0 0 46 40" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 28c-4.6-3.8-6.4-9.3-3.3-14.3 3.5-5.6 10.2-7.1 15.3-4.1 5.4 3.2 7.1 10.1 3.9 15.4-3.1 5.3-9.2 6.7-13.5 4.8"/>
        <path d="M10.2 20.1c-5.2 5-8 9.1-6.7 11.1 2 3.1 12.7-.2 24-7.1s19-15.1 16.7-17.7c-1.5-1.6-5.4-.8-10.2 1.1"/>
        <path d="m5.7 3.4.9 2.6 2.5.8-2.5 1-.9 2.5-.8-2.5-2.5-1 2.5-.8z" fill="currentColor" strokeWidth=".6"/>
        <path d="m37 28 .9 3.2 3 .8-3 1-.9 3.2-.8-3.2-3-1 3-.8z"/>
      </g>
    </svg>
  );
}

export function Star({ className = "" }: { className?: string }) {
  return <svg className={className} viewBox="0 0 30 38" aria-hidden="true" fill="none">
    <path d="M15 1c-.8 12.1-2.6 15.4-13.8 17.6C12.7 20.4 14.2 24.1 15 37c.8-12.9 2.7-16.6 13.7-18.4C17.7 16.4 15.7 13.1 15 1Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
  </svg>;
}

export function TurtleMark() {
  return <svg className="turtle-mark" viewBox="0 0 49 28" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 17c3-1 4-4 6-7C16 .5 32 3 36 14l3-3c2-2 7-.5 7 2.5 0 3.6-5 5.1-8 5l-3 2-5-.8 2.3 4.2c.7 2-2.2 2.3-4 .6l-3.5-4.1-8.5.2-5 4c-2.2 1.4-4 .1-3-1.6l2.5-4.3L4 18Z"/>
    <path d="M7.5 16c6 4 23 4.2 28-1M10 13.4l6-1.2 4-6m-4 6 4.4 5.6m-1-10 6.6.4 4.4 5.1-2.5 4.2m2.5-4.2 3.3-.5"/>
    <circle cx="42.3" cy="13.1" r=".8" fill="currentColor" stroke="none"/>
  </svg>;
}
